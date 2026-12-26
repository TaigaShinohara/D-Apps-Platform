import { readFileSync, readdirSync } from 'node:fs';
export function readRevocations() {
  const revoked = JSON.parse(
    readFileSync('config/revoked-downloads.json', 'utf8'),
  );
  if (
    !Array.isArray(revoked) ||
    revoked.some(
      (path) =>
        typeof path !== 'string' ||
        !/^\/downloads\/[a-z0-9-]+\/\d+\.\d+\.\d+\/[A-Za-z0-9._-]+$/.test(path),
    )
  )
    throw new Error('Invalid revoked download path');
  return revoked;
}
export function withoutRevoked(catalog, revoked) {
  return catalog
    .map((app) => ({
      ...app,
      distributions: app.distributions.filter(
        (item) =>
          item.kind !== 'direct' ||
          !revoked.includes(
            `/downloads/${app.id}/${item.version}/${item.filename}`,
          ),
      ),
    }))
    .filter((app) => app.distributions.length > 0);
}
export function readCatalog({ includeRevoked = false } = {}) {
  const catalog = readdirSync('src/data')
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => JSON.parse(readFileSync(`src/data/${name}`, 'utf8')));
  return includeRevoked ? catalog : withoutRevoked(catalog, readRevocations());
}

export function readDirectDownloads() {
  const downloads = readCatalog().flatMap((app) =>
    app.distributions
      .filter((item) => item.kind === 'direct')
      .map((item) => ({
        app: app.id,
        item,
        path: `/downloads/${app.id}/${item.version}/${item.filename}`,
      })),
  );

  const policies = JSON.parse(
    readFileSync('config/release-policies.json', 'utf8'),
  );
  const filenames = new Set();
  return downloads.map((download) => {
    const { app, item, path } = download;
    const policy = policies[path];
    if (
      !policy ||
      !/^[a-z][a-z0-9-]*$/.test(app) ||
      !/^\d+\.\d+\.\d+$/.test(item.version) ||
      !/^[A-Za-z0-9][A-Za-z0-9._-]*\.zip$/.test(item.filename) ||
      item.platform !== 'macOS' ||
      !/^[A-Za-z0-9][\w.-]*$/.test(policy.repository ?? '') ||
      !/^[A-Za-z0-9][A-Za-z0-9 ._-]*\.app$/.test(policy.bundle ?? '') ||
      !/^[\w.-]+$/.test(policy.identifier ?? '') ||
      !/^[A-Z0-9]{10}$/.test(policy.team ?? '') ||
      item.source !==
        `https://github.com/TaigaShinohara/${policy.repository}/releases/download/v${item.version}/${item.filename}`
    )
      throw new Error('Missing or invalid macOS release policy: ' + path);
    // Local previews and release fetches share a flat directory, also on macOS.
    const name = item.filename.toLowerCase();
    if (filenames.has(name))
      throw new Error('Duplicate release filename: ' + name);
    filenames.add(name);
    return {
      ...download,
      policy,
      reportPath: `.artifacts/releases/${item.filename}.verification.json`,
    };
  });
}
