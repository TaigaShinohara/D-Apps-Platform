import test from 'node:test';
import assert from 'node:assert/strict';
import { gunzipSync } from 'node:zlib';
import {
  encodeFiles,
  stageVersion,
  verifyStaged,
  releaseVersion,
  releaseLabels,
  validateUploadURL,
} from '../scripts/firebase-api.mjs';
import { hostingConfig, servingConfig } from '../scripts/firebase-config.mjs';
import {
  verifyLock,
  verifyRevocationHistory,
} from '../scripts/verify-distribution-lock.mjs';
import { withoutRevoked } from '../src/lib/catalog-data.mjs';

const site = 'd-apps-test';
const version = `sites/${site}/versions/v1`;
const commit = 'a'.repeat(40);
const config = servingConfig(hostingConfig());
const files = {
  '/404.html': Buffer.from('not found'),
  '/ja/index.html': Buffer.from('日本語'),
};
const { hashes } = encodeFiles(files);
const remote = {
  status: 'FINALIZED',
  config,
  labels: releaseLabels(commit, config, hashes),
};

test('staging uploads gzip bytes, reads back finalized files/config, and never publishes', async () => {
  const calls: string[] = [];
  let uploaded = 0;
  const api = async (method: string, path: string, data: any) => {
    calls.push(`${method} ${path}`);
    if (path === `sites/${site}/versions`) return { name: version };
    if (path.endsWith(':populateFiles')) {
      assert.deepEqual(data.files, hashes);
      return {
        uploadUrl: `https://upload-firebasehosting.googleapis.com/upload/${version}/files`,
        uploadRequiredHashes: Object.values(hashes),
      };
    }
    if (method === 'GET' && path === version) return remote;
    if (method === 'GET' && path.includes('/files?'))
      return {
        files: Object.entries(hashes).map(([path, hash]) => ({
          path,
          hash,
          status: 'ACTIVE',
        })),
      };
    assert.equal(data.status, 'FINALIZED');
    return { status: 'FINALIZED' };
  };
  await stageVersion({
    api,
    upload: async (url: string, bytes: Buffer) => {
      const path = Object.keys(hashes).find((p) => url.endsWith(hashes[p]))!;
      assert.deepEqual(gunzipSync(bytes), files[path as keyof typeof files]);
      uploaded++;
    },
    site,
    commit,
    config,
    files,
  });
  assert.equal(uploaded, 2);
  assert.ok(calls.includes(`GET ${version}`));
  assert.ok(calls.some((call) => call.startsWith(`GET ${version}/files?`)));
  assert.equal(
    calls.some((call) => call.includes('/releases')),
    false,
  );
});

test('staging rejects foreign sites, malicious upload targets and unknown hashes', async () => {
  assert.throws(() =>
    validateUploadURL(
      site,
      version,
      `https://evil.example/upload/${version}/files`,
    ),
  );
  assert.throws(() =>
    validateUploadURL(
      site,
      version,
      `https://upload-firebasehosting.googleapis.com/upload/${version}/files?redirect=x`,
    ),
  );
  assert.throws(() => encodeFiles({ '/../secret': Buffer.from(''), ...files }));
  assert.throws(() => encodeFiles({ '/__/auth': Buffer.from(''), ...files }));
  await assert.rejects(
    stageVersion({
      api: async () => ({ name: 'sites/another-site/versions/v1' }),
      upload: async () => assert.fail(),
      site,
      commit,
      config,
      files,
    }),
    /another site/,
  );
  await assert.rejects(
    stageVersion({
      api: async (_m: string, path: string) =>
        path.endsWith('/versions')
          ? { name: version }
          : {
              uploadUrl: `https://upload-firebasehosting.googleapis.com/upload/${version}/files`,
              uploadRequiredHashes: ['unknown'],
            },
      upload: async () => assert.fail(),
      site,
      commit,
      config,
      files,
    }),
    /unknown upload hash/,
  );
});

function fakeRelease({
  changedConfig = false,
  extraFile = false,
  changedLive = false,
  wrongCommit = false,
} = {}) {
  let published = false;
  const api = async (method: string, path: string) => {
    if (path === version)
      return {
        ...remote,
        config: changedConfig
          ? { ...config, rewrites: [{ glob: '**', path: '/ja/index.html' }] }
          : config,
        labels: wrongCommit ? {} : remote.labels,
      };
    if (path.includes('/files?'))
      return {
        files: [
          ...Object.entries(hashes).map(([path, hash]) => ({
            path,
            hash,
            status: 'ACTIVE',
          })),
          ...(extraFile
            ? [{ path: '/secret', hash: 'bad', status: 'ACTIVE' }]
            : []),
        ],
      };
    if (method === 'POST') {
      published = true;
      return { name: `sites/${site}/releases/r1`, version: { name: version } };
    }
    return {
      releases:
        published || changedLive ? [{ version: { name: version } }] : [],
    };
  };
  return { api, published: () => published };
}
test('staging rejects finalized versions whose remote config, files or commit differ', async () => {
  for (const options of [
    { changedConfig: true },
    { extraFile: true },
    { wrongCommit: true },
  ]) {
    const fake = fakeRelease(options);
    await assert.rejects(
      stageVersion({
        api: async (method: string, path: string) => {
          if (path === `sites/${site}/versions`) return { name: version };
          if (path.endsWith(':populateFiles')) return {};
          if (method === 'PATCH') return { status: 'FINALIZED' };
          return fake.api(method, path);
        },
        upload: async () =>
          assert.fail('Already uploaded files need no upload'),
        site,
        commit,
        config,
        files,
      }),
    );
    assert.equal(fake.published(), false);
  }
});
test('publication refuses changed config, unexpected files, commit and live-version mismatch', async () => {
  for (const options of [
    { changedConfig: true },
    { extraFile: true },
    { wrongCommit: true },
    { changedLive: true },
  ]) {
    const fake = fakeRelease(options);
    await assert.rejects(
      releaseVersion({
        api: fake.api,
        site,
        version,
        commit,
        config,
        files,
        expectedCurrent: 'NONE',
      }),
    );
    assert.equal(fake.published(), false);
  }
});
test('publication verifies files and reads back the released version', async () => {
  const fake = fakeRelease();
  const result = await releaseVersion({
    api: fake.api,
    site,
    version,
    commit,
    config,
    files,
    expectedCurrent: 'NONE',
  });
  assert.equal(fake.published(), true);
  assert.equal(result.version, version);
});
test('publication saves its receipt before retrying delayed read-back without another POST', async () => {
  const fake = fakeRelease();
  const records: Array<{ status: string; release?: string }> = [];
  let posts = 0;
  let readbacks = 0;
  const result = await releaseVersion({
    api: async (method: string, path: string) => {
      if (method === 'POST') posts++;
      if (method === 'GET' && path.includes('/releases?') && fake.published()) {
        assert.equal(records.at(-1)?.status, 'accepted');
        assert.equal(records.at(-1)?.release, `sites/${site}/releases/r1`);
        readbacks++;
        if (readbacks === 1) throw new Error('HTTP 503');
        if (readbacks === 2) return { releases: [] };
      }
      return fake.api(method, path);
    },
    site,
    version,
    commit,
    config,
    files,
    expectedCurrent: 'NONE',
    recordRelease: async (record: (typeof records)[number]) => {
      records.push(record);
    },
    wait: async () => {},
  });
  assert.equal(posts, 1);
  assert.equal(readbacks, 3);
  assert.deepEqual(
    records.map((record) => record.status),
    ['submission-unconfirmed', 'accepted', 'confirmed'],
  );
  assert.equal(result.release, `sites/${site}/releases/r1`);
});
test('publication retains the last known state when the response or read-back is unavailable', async () => {
  for (const failedMethod of ['POST', 'GET']) {
    const fake = fakeRelease();
    const records: Array<{ status: string; release?: string }> = [];
    let posts = 0;
    let readbacks = 0;
    await assert.rejects(
      releaseVersion({
        api: async (method: string, path: string) => {
          const result = await fake.api(method, path);
          if (method === 'POST') {
            posts++;
            if (failedMethod === method) throw new Error('Request timed out');
          }
          if (
            method === 'GET' &&
            path.includes('/releases?') &&
            fake.published()
          ) {
            readbacks++;
            throw new Error('HTTP 503');
          }
          return result;
        },
        site,
        version,
        commit,
        config,
        files,
        expectedCurrent: 'NONE',
        recordRelease: async (record: (typeof records)[number]) => {
          records.push(record);
        },
        wait: async () => {},
      }),
      /inspect .*before retrying/,
    );
    assert.equal(posts, 1);
    assert.equal(readbacks, failedMethod === 'POST' ? 0 : 3);
    assert.equal(
      records.at(-1)?.status,
      failedMethod === 'POST' ? 'submission-unconfirmed' : 'accepted',
    );
    assert.equal(
      records.at(-1)?.release,
      failedMethod === 'POST' ? undefined : `sites/${site}/releases/r1`,
    );
  }
});
test('verification records only the two known Firebase-managed routes across pages', async () => {
  const managed = ['/__/firebase/init.js', '/__/firebase/init.json'].map(
    (path) => ({
      path,
      hash: 'b'.repeat(64),
      status: 'ACTIVE',
    }),
  );
  const result = await verifyStaged({
    api: async (_method: string, path: string) => {
      if (path === version) return remote;
      if (path.includes('pageToken=next')) return { files: managed };
      return {
        files: Object.entries(hashes).map(([path, hash]) => ({
          path,
          hash,
          status: 'ACTIVE',
        })),
        nextPageToken: 'next',
      };
    },
    site,
    version,
    commit,
    config,
    files,
  });
  assert.deepEqual(
    result.managedFiles,
    Object.fromEntries(managed.map((f) => [f.path, f.hash])),
  );
});
test('verification still rejects unknown reserved paths, duplicate and invalid managed entries, and altered app hashes', async () => {
  const base = Object.entries(hashes).map(([path, hash]) => ({
    path,
    hash,
    status: 'ACTIVE',
  }));
  const managed = {
    path: '/__/firebase/init.js',
    hash: 'b'.repeat(64),
    status: 'ACTIVE',
  };
  for (const inventory of [
    [...base, { ...managed, path: '/__/unexpected.js' }],
    [...base, managed, managed],
    [...base, { ...managed, hash: 'invalid' }],
    [...base, { ...managed, status: 'NOT_UPLOADED' }],
    base.map((f) => ({ ...f, status: 'NOT_UPLOADED' })),
    base.map((f) => ({ ...f, status: undefined })),
    base.map((f) => ({ ...f, hash: 'c'.repeat(64) })),
  ]) {
    await assert.rejects(
      verifyStaged({
        api: async (_method: string, path: string) =>
          path === version ? remote : { files: inventory },
        site,
        version,
        commit,
        config,
        files,
      }),
    );
  }
});
test('immutable URL history cannot be changed or deleted, and revocations remove links', () => {
  const path = '/downloads/example/1.0.0/example.zip';
  const previous = { [path]: { sha256: 'a'.repeat(64), bytes: 10 } };
  verifyLock(previous, previous);
  assert.throws(() => verifyLock({}, previous));
  assert.throws(() => verifyRevocationHistory([], [path]));
  verifyRevocationHistory([path], [path]);
  assert.throws(() =>
    verifyLock({ [path]: { sha256: 'b'.repeat(64), bytes: 10 } }, previous),
  );
  const app = {
    id: 'example',
    distributions: [
      { kind: 'direct', version: '1.0.0', filename: 'example.zip' },
    ],
  };
  assert.deepEqual(withoutRevoked([app], [path]), []);
  assert.equal(
    withoutRevoked(
      [{ ...app, distributions: [...app.distributions, { kind: 'store' }] }],
      [path],
    )[0].distributions.length,
    1,
  );
});
