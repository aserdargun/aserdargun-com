import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const base = new URL(process.env.JPA_BASE_URL || 'https://aserdargun.com/jpa/')
assert.equal(base.protocol, 'https:')
assert.equal(base.pathname, '/jpa/')
const expected = execFileSync('git', ['log', '-1', '--format=%H', '--', '.'], { encoding: 'utf8' }).trim()
const local = JSON.parse(readFileSync('dist/release.json', 'utf8'))
assert.equal(local.commit, expected, 'Build from a clean checkout at the intended commit')
const types = {
  js: /(application|text)\/javascript/,
  css: /text\/css/,
  html: /text\/html/,
  woff2: /font\/woff2|application\/(font-woff|octet-stream)/,
  json: /application\/json/,
  webp: /image\/webp/,
  svg: /image\/svg\+xml/,
  txt: /text\/plain/,
}
async function get(path) {
  const response = await fetch(new URL(path, base), { cache: 'no-store', signal: AbortSignal.timeout(30000) })
  assert.equal(response.status, 200, path)
  assert.match(response.headers.get('content-type') || '', types[path.split('.').at(-1) || 'html'], path)
  return Buffer.from(await response.arrayBuffer())
}
const production = JSON.parse((await get('release.json')).toString())
assert.deepEqual(production, local)
const paths = Object.entries(local.files)
for (let i = 0; i < paths.length; i += 4) {
  await Promise.all(
    paths.slice(i, i + 4).map(async ([name, record]) => {
      const bytes = await get(name)
      assert.equal(bytes.length, record.bytes, name)
      assert.equal(createHash('sha256').update(bytes).digest('hex'), record.sha256, name)
    }),
  )
}
assert.equal(
  createHash('sha256')
    .update(await get(''))
    .digest('hex'),
  local.files['index.html'].sha256,
)
console.log(base.href, expected, paths.length, 'files verified plus manifest and directory index')
