import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  symlink,
  rm,
  access,
} from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { sha256, readVerifiedFiles } from '../scripts/prepare-hosting.mjs';

test('bundle refuses tampered/unsigned files and revocation works without the upstream ZIP', async () => {
  const root = await mkdtemp(join(tmpdir(), 'd-apps-bundle-'));
  const script = resolve('scripts/prepare-hosting.mjs');
  const verifier = resolve('scripts/verify-release.mjs');
  const path = '/downloads/oneclip/1.0.1/OneClip-1.0.1.zip';
  const bytes = Buffer.from('synthetic binary, never distributed');
  const item = {
    kind: 'direct',
    platform: 'macOS',
    source:
      'https://github.com/TaigaShinohara/OneClip/releases/download/v1.0.1/OneClip-1.0.1.zip',
    version: '1.0.1',
    filename: 'OneClip-1.0.1.zip',
    bytes: bytes.length,
    sha256: sha256(bytes),
  };
  const run = (signing = false) =>
    execFileSync(
      process.execPath,
      [script, ...(signing ? ['--require-signing'] : [])],
      { cwd: root, stdio: 'pipe' },
    );
  try {
    for (const directory of [
      'dist',
      'src/data',
      'config',
      'infra/generated',
      '.artifacts/releases',
    ])
      await mkdir(join(root, directory), { recursive: true });
    await writeFile(
      join(root, 'config/release-policies.json'),
      await readFile('config/release-policies.json'),
    );
    await writeFile(join(root, 'dist/404.html'), 'not found');
    await writeFile(
      join(root, 'src/data/oneclip.json'),
      JSON.stringify({ id: 'oneclip', distributions: [item] }),
    );
    await writeFile(
      join(root, 'config/distribution-lock.json'),
      JSON.stringify({ [path]: { sha256: item.sha256, bytes: item.bytes } }),
    );
    await writeFile(join(root, 'config/revoked-downloads.json'), '[]');
    await writeFile(
      join(root, 'infra/generated/manifest.json'),
      JSON.stringify({ revoked: [], downloads: [path] }),
    );
    const zip = join(root, '.artifacts/releases', item.filename);
    await writeFile(zip, bytes);
    run();
    assert.deepEqual(
      await readFile(join(root, '.artifacts/hosting/public', path)),
      bytes,
    );
    const publicDir = join(root, '.artifacts/hosting/public');
    const hashes = JSON.parse(
      await readFile(join(root, '.artifacts/hosting/hashes.json'), 'utf8'),
    );
    assert.deepEqual((await readVerifiedFiles(hashes, publicDir))[path], bytes);
    await writeFile(join(publicDir, path), 'changed');
    await assert.rejects(
      readVerifiedFiles(hashes, publicDir),
      /changed after verification/,
    );
    assert.throws(() => run(true));
    await writeFile(zip, 'tampered');
    assert.throws(() => run());
    await writeFile(zip, bytes);
    await symlink(zip, join(root, 'dist/unapproved.zip'));
    assert.throws(() => run());
    await rm(join(root, 'dist/unapproved.zip'));
    await writeFile(
      join(root, 'config/revoked-downloads.json'),
      JSON.stringify([path]),
    );
    assert.throws(() => run(), /Stale distribution manifest/);
    await writeFile(
      join(root, 'infra/generated/manifest.json'),
      JSON.stringify({ revoked: [path], downloads: [] }),
    );
    await rm(zip);
    const unavailableUpstream =
      'data:text/javascript,' +
      encodeURIComponent(
        'globalThis.fetch = async () => { throw new Error("Upstream ZIP unavailable"); };',
      );
    execFileSync(
      process.execPath,
      ['--import', unavailableUpstream, verifier, '--fetch', '--macos'],
      { cwd: root, stdio: 'pipe' },
    );
    await assert.rejects(
      access(
        join(root, '.artifacts/releases/OneClip-1.0.1.zip.verification.json'),
      ),
    );
    run(true);
    await assert.rejects(access(join(root, '.artifacts/hosting/public', path)));
    assert.equal(
      await readFile(join(root, '.artifacts/hosting/public/404.html'), 'utf8'),
      'not found',
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test('each active macOS release needs its own policy, bytes and signing report', async () => {
  const root = await mkdtemp(join(tmpdir(), 'd-apps-multiple-'));
  const json = (path: string, value: unknown) =>
    writeFile(join(root, path), JSON.stringify(value));
  const run = (script: string, ...args: string[]) =>
    execFileSync(
      process.execPath,
      [resolve('scripts/' + script + '.mjs'), ...args],
      { cwd: root, stdio: 'pipe' },
    );
  try {
    for (const path of [
      'config',
      'dist',
      'src/data',
      'infra/generated',
      '.artifacts/releases',
    ])
      await mkdir(join(root, path), { recursive: true });

    await json('config/revoked-downloads.json', []);
    const lock: Record<string, unknown> = {};
    const policies: Record<string, unknown> = {};
    for (const app of ['first', 'second']) {
      const filename = app + '.zip',
        path = '/downloads/' + app + '/1.0.0/' + filename;
      const bytes = Buffer.from('fixture-' + app);
      await writeFile(join(root, '.artifacts/releases', filename), bytes);
      const record = { bytes: bytes.length, sha256: sha256(bytes) };
      lock[path] = record;
      policies[path] = {
        repository: app,
        bundle: app + '.app',
        identifier: 'test.' + app,
        team: 'TESTTEAM01',
      };
      await json('src/data/' + app + '.json', {
        id: app,
        distributions: [
          {
            kind: 'direct',
            platform: 'macOS',
            version: '1.0.0',
            filename,
            ...record,
            source:
              'https://github.com/TaigaShinohara/' +
              app +
              '/releases/download/v1.0.0/' +
              filename,
          },
        ],
      });
    }
    await json('infra/generated/manifest.json', {
      revoked: [],
      downloads: Object.keys(lock),
    });
    await json('config/distribution-lock.json', lock);
    await json('config/release-policies.json', {});
    assert.throws(() => run('verify-release'), /release policy/);
    await json('config/release-policies.json', policies);
    run('verify-release');
    run('prepare-hosting');
    for (const app of ['first', 'second']) {
      const reportPath =
        '.artifacts/releases/' + app + '.zip.verification.json';
      const report = JSON.parse(await readFile(join(root, reportPath), 'utf8'));
      assert.equal(report.app, app);
      assert.equal(report.signing, 'not-checked');
      assert.throws(
        () => run('prepare-hosting', '--require-signing'),
        /signing verification/,
      );
      await json(reportPath, {
        ...report,
        signing: 'passed',
        team: 'TESTTEAM01',
        identifier: 'test.' + app,
        bundle: app + '.app',
      });
    }
    run('prepare-hosting', '--require-signing');
    for (const path of Object.keys(lock))
      await access(join(root, '.artifacts/hosting/public', path));
    const path = '.artifacts/releases/second.zip.verification.json';
    const valid = JSON.parse(await readFile(join(root, path), 'utf8'));
    for (const change of [
      { bytes: 0 },
      { integrity: 'failed' },
      { team: 'OTHER' },
      { checkedAt: '2000-01-01T00:00:00Z' },
    ]) {
      await json(path, { ...valid, ...change });
      assert.throws(
        () => run('prepare-hosting', '--require-signing'),
        /signing verification/,
      );
    }
    await writeFile(join(root, '.artifacts/releases/second.zip'), 'invalid');
    assert.throws(() => run('verify-release'), /integrity mismatch/);
    await assert.rejects(access(join(root, path)));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
