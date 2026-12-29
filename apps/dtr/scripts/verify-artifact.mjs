import fs from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
const release = JSON.parse(fs.readFileSync('dist/release.json', 'utf8'));
assert.equal(release.repository, 'aserdargun/aserdargun-com');
assert.equal(release.directory, 'apps/dtr');
if (process.env.GITHUB_SHA) assert.equal(release.commit, process.env.GITHUB_SHA);
for (const [file, sha] of Object.entries(release.assets))
  assert.equal(
    createHash('sha256')
      .update(fs.readFileSync('dist/' + file))
      .digest('hex'),
    sha,
    file,
  );
const html = fs.readFileSync('dist/index.html', 'utf8');
assert.match(html, /DTR — Digital Triplet Laboratory/);
for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))
  assert.ok(fs.existsSync('dist' + match[1]), match[1]);
const config = JSON.parse(fs.readFileSync('dist/staticwebapp.config.json', 'utf8'));
assert.ok(config.globalHeaders['Content-Security-Policy']);
assert.ok(
  config.routes.some(
    (r) => r.route === '/release.json' && r.headers['Cache-Control'] === 'no-cache',
  ),
);
console.log('Artifact verified: HTML, asset hashes, configuration and release identity.');
