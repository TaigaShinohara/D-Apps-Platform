import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import {
  readDirectDownloads,
  readRevocations,
} from '../src/lib/catalog-data.mjs';
import { scriptIntegrity, securityHeaders } from '../src/lib/security.mjs';

const get = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    redirect: 'manual',
    signal: AbortSignal.timeout(30000),
  });
  for (const key of [
    'content-security-policy',
    'x-content-type-options',
    'referrer-policy',
    'x-frame-options',
  ])
    assert.equal(
      response.headers.get(key),
      securityHeaders[key],
      url + ' ' + key,
    );
  assert.equal(response.headers.get('set-cookie'), null, url);
  return response;
};

export async function verifyOrigin(origin) {
  const script = await get(origin + '/scripts/filter.js');
  assert.equal(script.status, 200);
  assert.equal(
    'sha384-' +
      createHash('sha384')
        .update(Buffer.from(await script.arrayBuffer()))
        .digest('base64'),
    scriptIntegrity,
    script.url,
  );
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
    for (const options of [
      {},
      { method: 'HEAD' },
      { headers: { Range: 'bytes=0-15' } },
    ]) {
      const response = await get(origin + path, options);
      assert.equal(response.status, 404, response.url);
      await response.body?.cancel();
    }
  }
  for (const { item, path } of readDirectDownloads()) {
    const response = await get(origin + path);
    assert.equal(response.status, 200, response.url);
    assert.equal(
      response.headers.get('content-disposition'),
      `attachment; filename="${item.filename}"`,
      response.url,
    );
    let bytes = 0;
    const hash = createHash('sha256');
    for await (const chunk of response.body) {
      bytes += chunk.length;
      assert.ok(bytes <= item.bytes, response.url);
      hash.update(chunk);
    }
    assert.equal(bytes, item.bytes, response.url);
    assert.equal(hash.digest('hex'), item.sha256, response.url);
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
      const redirect = await fetch('https://www.dobulab.com/en/apps/', {
        redirect: 'manual',
        signal: AbortSignal.timeout(30000),
      });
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
