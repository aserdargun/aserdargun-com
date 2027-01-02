import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { cases, summary } from './cases.mjs'
import { filename } from '../src/model.ts'

const root = mkdtempSync(join(tmpdir(), 'bld-'))
const compiler = process.env.BLOOD_BIN || 'blood'
function run(cwd, ...args) {
  const r = spawnSync(compiler, args, {
    cwd,
    encoding: 'utf8',
    timeout: 60000,
    env: { ...process.env, BLOOD_TOOLCHAIN: 'local', BLOOD_NO_VERDICT_CACHE: '1' },
  })
  if (r.error) throw r.error
  return r
}

try {
  const version = run(root, '--version').stdout.trim()
  assert.match(version, /^blood 0\.0\.30\b/)
  const init = run(root, 'new', 'tram')
  assert.equal(init.status, 0, init.stderr)
  const cwd = join(root, 'tram')
  const observed = new Map()
  for (const [source, expected] of cases()) {
    writeFileSync(join(cwd, filename), source)
    const r = run(cwd, '--json', 'test', filename)
    const result = JSON.parse(r.stdout)
    assert.equal(result.picked, 1, source + r.stdout)
    assert.equal(result.skipped + result.cached, 0, source)
    if (expected === 'passed') {
      assert.equal(r.status, 0, source + r.stdout)
      assert.equal(result.passed, 1)
    } else {
      assert.ok(r.status > 0, source)
      if (expected === 'failed') {
        assert.equal(result.failed, 1, source + r.stdout)
        assert.match(result.choices[0].observation.detail, /true != false/)
      } else {
        assert.equal(result.refused, 1, source + r.stdout)
        assert.ok(result.refusals[0].why.includes('rejected ' + expected + ':'), source + r.stdout)
      }
    }
    observed.set(source, expected)
  }
  const report = { version, ...summary(observed) }
  console.log(report)
  if (process.argv.includes('--record'))
    writeFileSync(
      new URL('../tests/blood-check.json', import.meta.url),
      JSON.stringify(report, null, 2) + '\n',
    )
} finally {
  rmSync(root, { recursive: true, force: true })
}
