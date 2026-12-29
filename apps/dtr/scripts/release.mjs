import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
let commit = process.env.GITHUB_SHA;
if (!commit) {
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    commit = 'local-uncommitted';
  }
}
const files = [
  'index.html',
  'favicon.svg',
  'favicon-32.png',
  'apple-touch-icon.png',
  ...fs.readdirSync('dist/assets').map((name) => 'assets/' + name),
];
const assets = Object.fromEntries(
  files.map((file) => [
    file,
    createHash('sha256')
      .update(fs.readFileSync(path.join('dist', file)))
      .digest('hex'),
  ]),
);
fs.writeFileSync(
  'dist/release.json',
  JSON.stringify(
    {
      schemaVersion: 'dtr.release/1',
      repository: 'aserdargun/aserdargun-com',
      directory: 'apps/dtr',
      commit,
      builtAt: new Date().toISOString(),
      assets,
    },
    null,
    2,
  ) + '\n',
);
console.log('Release manifest:', commit, files.length, 'verified assets');
