import { readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const read = (name) => readFileSync('dist/' + name)
const { application, commit, files } = JSON.parse(read('release.json'))
assert.equal(application, 'JPA')
assert.match(commit, /^(local|[a-f0-9]{40})$/)
const html = read('index.html').toString()
assert.match(html, /JEPA Lab/)
const names = Object.keys(files)
for (const required of [
  'index.html',
  'mark.svg',
  'media/train.webp',
  'media/sail.webp',
  'media/balloon.webp',
  'licenses.txt',
])
  assert.ok(names.includes(required), required)
for (const [, resource] of html.matchAll(/(?:src|href)="\/jpa\/([^"]+)"/g))
  assert.ok(names.includes(resource), resource)
assert.equal(
  readdirSync('dist', { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length,
  names.length + 1,
)
for (const path of names) {
  assert.match(
    path,
    /^(?:index\.html|licenses\.txt|mark\.svg|media\/\w+\.webp|assets\/[\w-]+\.(?:js|css|woff2))$/,
  )
  const file = read(path)
  assert.equal(file.length, files[path].bytes)
  assert.equal(createHash('sha256').update(file).digest('hex'), files[path].sha256)
}
console.log('Checked', names.length, 'public files and release manifest')
