import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { actions, clock, compare, ownership, service, transfer } from '../src/model.ts'
import { cases, summary } from '../scripts/cases.mjs'

test('the full lesson still matches the sources and verdicts checked with Blood', () => {
  const { version, ...report } = JSON.parse(readFileSync(new URL('./blood-check.json', import.meta.url)))
  assert.match(version, /^blood 0\.0\.30\b/)
  assert.equal(report.count, 140)
  assert.deepEqual(
    summary(cases()),
    report,
    'Review model changes and rerun npm run verify:blood -- --record',
  )
})

test('the gate and the rule disagree only on the inclusive boundary', () => {
  assert.deepEqual([0, 9, 29, 30, 59, 60].map(clock), ['09:00', '09:09', '09:29', '09:30', '09:59', '10:00'])
  for (let i = 0; i <= 60; i++) {
    assert.equal(compare(i, '<').actual, i <= 29)
    assert.equal(compare(i, '<=').matches, i !== 30)
  }
  for (const ns of [[], [-1], [1.2], [61], [NaN]]) assert.throws(() => transfer(ns, '<'), RangeError)
})

test('a passing pair can miss the bug, adding 30 detects it without changing the expectations', () => {
  assert.equal(transfer([29, 31], '<=').verdict, 'passed')
  const wrong = transfer([29, 30, 31], '<=')
  const right = transfer([29, 30, 31], '<')
  assert.equal(wrong.verdict, 'failed')
  assert.equal(right.verdict, 'passed')
  assert.equal(wrong.source.replace('<=', '<'), right.source)
  assert.match(wrong.source, /assert valid\(30\) == false/)
})

test('only moving the original prevents the second read', () => {
  for (const mode of actions) {
    const p = ownership(mode)
    assert.ok(p.source.includes('let size = ' + p.call))
    assert.equal(p.verdict, mode === 'move' ? 'use_after_move' : 'passed')
  }
  assert.equal(ownership('clone').call, 'scan(pass.clone())')
  assert.match(ownership('mut').source, /assert size == 4/)
})

test('both halves of service wiring are necessary even on a fixed clock', () => {
  for (const minute of [29, 30]) {
    assert.equal(service(minute, 'connected').verdict, 'passed')
    for (const missing of ['needs', 'provide']) {
      const p = service(minute, missing)
      assert.ok(!p.source.includes(missing))
      assert.equal(p.verdict, 'service_wiring')
    }
  }
})
