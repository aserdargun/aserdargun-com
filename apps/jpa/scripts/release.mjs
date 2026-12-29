import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'

const git = (args) => spawnSync('git', args, { encoding: 'utf8' })
const head = git(['log', '-1', '--format=%H', '--', '.']).stdout.trim()
const commit = head && !git(['status', '--porcelain', '--', '.']).stdout.trim() ? head : 'local'
const files = {}
for (const path of readdirSync('dist', { recursive: true, withFileTypes: true })) {
  if (!path.isFile() || path.name === 'release.json') continue
  const name = `${path.parentPath}/${path.name}`.replaceAll('\\', '/').slice(5)
  const data = readFileSync(`dist/${name}`)
  files[name] = { sha256: createHash('sha256').update(data).digest('hex'), bytes: data.length }
}
const manifest = { application: 'JPA', repository: 'aserdargun/aserdargun-com', commit, files }
writeFileSync('dist/release.json', JSON.stringify(manifest, null, 2) + '\n')
console.log('JEPA Lab build', commit)
