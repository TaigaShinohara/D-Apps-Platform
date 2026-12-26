// Exercise Astro's real page generation without touching the publishing checkout.
import assert from 'node:assert/strict';
import {
  cp,
  mkdtemp,
  readFile,
  rm,
  symlink,
  writeFile,
} from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
const root = await mkdtemp(join(tmpdir(), 'catalog-'));
const json = (path, data) => writeFile(join(root, path), JSON.stringify(data));
const read = async (path) => JSON.parse(await readFile(path, 'utf8'));
const build = () =>
  execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'pipe' });
const browser = await chromium.launch();
try {
  for (const name of [
    'public',
    'config',
    'scripts',
    'astro.config.mjs',
    'package.json',
    'tsconfig.json',
  ])
    await cp(name, join(root, name), { recursive: true });
  await symlink(resolve('node_modules'), join(root, 'node_modules'), 'dir');
  const template = await read('src/data/profilemaker.json');
  const direct = await read('src/data/oneclip.json');
  const item = direct.distributions.find((d) => d.kind === 'direct');
  const revokedPath = `/downloads/${direct.id}/${item.version}/${item.filename}`;
  await cp('src', join(root, 'src'), {
    recursive: true,
    filter: (path) => !path.endsWith('.json'),
  });
  await json('config/revoked-downloads.json', []);
  await json('src/data/oneclip.json', {
    ...direct,
    suspension: {
      date: '2026-11-20',
      reason: { ja: '停止理由', en: 'Reason' },
      guidance: { ja: '利用者への案内', en: 'Existing user guidance' },
    },
  });
  const page = await browser.newPage();
  // Keep the production CSP and integrity attributes on the generated pages.
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://catalog.test') return route.abort();
    const path = url.pathname.endsWith('/')
      ? url.pathname + 'index.html'
      : url.pathname;
    await route.fulfill({ path: join(root, 'dist', path) });
  });
  for (let count = 2; count <= 7; count++) {
    await json('src/data/app' + count + '.json', {
      ...template,
      id: 'app' + count,
      name: 'Fixture ' + count,
      iconFallback: 'FX',
    });
    if (count < 5) continue;
    build();
    for (const lang of ['ja', 'en']) {
      await page.goto('http://catalog.test/' + lang + '/apps/');
      assert.equal(await page.locator('[data-app-card]').count(), count);
      const category = page.locator('select[data-category]');
      assert.equal(await category.count(), count >= 6 ? 1 : 0);
      if (count >= 6) await category.selectOption('productivity');
      await page.locator('[data-platform]').selectOption('macOS');
      assert.equal(await page.locator('[data-app-card]:visible').count(), 1);
      assert.equal(
        await page.getByRole('status').innerText(),
        lang === 'ja' ? '1件' : '1 app',
      );
    }
    console.log('Verified both locales with ' + count + ' listings.');
  }
  await json('config/revoked-downloads.json', [revokedPath]);
  build();
  execFileSync(process.execPath, ['scripts/verify-site.mjs'], { cwd: root });
  execFileSync(process.execPath, ['scripts/verify-firebase.mjs'], {
    cwd: root,
  });
  for (const lang of ['ja', 'en']) {
    await page.goto('http://catalog.test/' + lang + '/apps/oneclip/');
    assert.equal(await page.locator('[data-stopped]').count(), 1);
    assert.match(
      await page.locator('[data-stopped]').innerText(),
      lang === 'ja' ? /利用者への案内/ : /Existing user guidance/,
    );
    assert.equal(
      await page.locator('a[download],#get-app,.steps,.app-hero-get').count(),
      0,
    );
    await page.goto('http://catalog.test/' + lang + '/apps/');
    assert.equal(await page.locator('a[href$="/apps/oneclip/"]').count(), 0);
  }
  console.log('Verified suspended listing, instructions and unavailable ZIP.');
} finally {
  await browser.close();
  await rm(root, { recursive: true, force: true });
}
