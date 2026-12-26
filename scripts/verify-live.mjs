import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  readDirectDownloads,
  readRevocations,
} from '../src/lib/catalog-data.mjs';
import { scriptIntegrity } from '../src/lib/security.mjs';

const get = (url) =>
  fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30000) });

export async function verifyOrigin(origin) {
  for (const lang of ['ja', 'en']) {
    const home = await get(origin + '/' + lang + '/');
    assert.equal(home.status, 200, home.url);
    assert.ok((await home.text()).includes(`href="/${lang}/apps/"`), home.url);
    const page = await get(origin + '/' + lang + '/apps/');
    assert.equal(page.status, 200, page.url);
    const html = await page.text();
    assert.ok(
      html.includes(`href="/${lang === 'ja' ? 'en' : 'ja'}/apps/"`),
      page.url,
    );
    assert.ok(html.includes(`integrity="${scriptIntegrity}"`), page.url);
  }
  for (const path of ['/missing-file.zip', ...readRevocations()]) {
    const response = await get(origin + path);
    assert.equal(response.status, 404, response.url);
    await response.body?.cancel();
  }
  for (const { item, path } of readDirectDownloads()) {
    const response = await get(origin + path);
    assert.equal(response.status, 200, response.url);
    const bytes = Buffer.from(await response.arrayBuffer());
    assert.equal(bytes.length, item.bytes, response.url);
    assert.equal(
      createHash('sha256').update(bytes).digest('hex'),
      item.sha256,
      response.url,
    );
  }
  console.log(
    'Verified bilingual catalogs, 404 and active downloads on',
    origin,
  );
}

if (process.argv[1]?.endsWith('/verify-live.mjs')) {
  const site = 'd-apps-deepledeeple';
  const canonical = 'https://dobulab.com';
  for (let attempt = 1; ; attempt++) {
    try {
      const redirect = await get('https://www.dobulab.com/en/apps/');
      assert.ok([301, 302, 307, 308].includes(redirect.status));
      assert.equal(redirect.headers.get('location'), canonical + '/en/apps/');
      console.log('Verified www redirect');
      for (const origin of [
        canonical,
        `https://${site}.web.app`,
        `https://${site}.firebaseapp.com`,
      ])
        await verifyOrigin(origin);
      break;
    } catch (error) {
      if (attempt >= 6) throw error;
      console.warn(error.message);
      await sleep(15000);
    }
  }
}
