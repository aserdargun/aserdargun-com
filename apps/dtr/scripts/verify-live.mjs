import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const base = new URL(process.argv[2]);
assert.equal(base.protocol, 'https:');
assert.ok(
  [
    'https://aserdargun.com',
    'https://red-tree-06630f303.7.azurestaticapps.net',
    'https://aserdargun-com.aserdargun.workers.dev',
  ].includes(base.origin),
);
assert.equal(base.pathname, '/dtr/');
const request = async (file) => {
  const response = await fetch(new URL(file, base), { signal: AbortSignal.timeout(30000) });
  assert.equal(response.status, 200, file);
  return response;
};
const response = await request('release.json');
assert.match(response.headers.get('content-type'), /application\/json/);
const release = await response.json();
assert.equal(release.repository, 'aserdargun/aserdargun-com');
assert.equal(release.directory, 'apps/dtr');
assert.match(release.commit, /^[a-f0-9]{40}$/);
assert.equal(release.commit, process.env.DTR_EXPECTED_SHA ?? process.env.GITHUB_SHA);
await Promise.all(
  Object.entries(release.assets).map(async ([file, sha]) => {
    const r = await request(file);
    const type = r.headers.get('content-type');
    if (file.endsWith('.js')) assert.match(type, /javascript/);
    if (file.endsWith('.css')) assert.match(type, /text\/css/);
    if (file.endsWith('.svg')) assert.match(type, /image\/svg\+xml/);
    if (file.endsWith('.png')) assert.match(type, /image\/png/);
    if (file === 'index.html') {
      assert.match(type, /text\/html/);
      assert.match(r.headers.get('content-security-policy'), /script-src 'self'/);
      assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
    }
    assert.equal(
      createHash('sha256')
        .update(Buffer.from(await r.arrayBuffer()))
        .digest('hex'),
      sha,
      file,
    );
  }),
);
console.log(
  JSON.stringify(
    {
      url: base.href,
      commit: release.commit,
      builtAt: release.builtAt,
      verifiedAssets: Object.keys(release.assets).length,
      status: 'PASS',
    },
    null,
    2,
  ),
);
