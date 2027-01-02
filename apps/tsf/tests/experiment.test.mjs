import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import {
  pair,
  best,
  compare,
  scenarios,
  methods,
  targets,
  readSettings,
  windowExercise,
} from '../src/experiment.ts'

const json = (path) => JSON.parse(readFileSync(path))
const traces = json('public/p101/traces.json')
const predictions = json('public/p101/predictions.json')
const expected = json('experiment/summary.json')
const data = pair(traces, predictions)
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, a + ' vs ' + b)
for (const id of scenarios) {
  test(id + ' · 100 seeds, two targets, same physical trajectory and Python reference', () => {
    const runs = data[id]
    assert.equal(runs.length, 100)
    for (const run of runs) {
      assert.deepEqual(run.process, runs[0].process)
      assert.equal(run.past.length, 21)
      assert.deepEqual(run.last, Array(60).fill(run.past[20]))
    }
    assert.notDeepEqual(runs[0].sensor, runs[1].sensor)
    const result = compare(runs, 60)
    assert.equal(result.changes.length, { bias: 100, resistance: 0, mismatch: 1, nominal: 22 }[id])
    assert.equal(result.changes.length, expected[id].changed_best)
    for (const t of targets) {
      for (const m of methods) {
        close(result.mean[t][m], expected[id].mae[t][m])
        assert.equal(result.wins[t][m], expected[id].wins[t][m] ?? 0)
      }
    }
  })
}

test('shorter horizons score a prefix, independent of trailing-mean exercise and target selection', () => {
  const runs = data.bias
  const run = runs[0]
  const before = structuredClone(run)
  for (const h of [10, 30, 60]) {
    const {
      scores: [score],
    } = compare(runs, h)
    for (const t of targets) {
      for (const m of methods) {
        const error =
          run[t]
            .slice(0, h)
            .map((x, i) => Math.abs(x - run[m][i]))
            .reduce((a, b) => a + b) / h
        close(score[t][m], error)
      }
      close(windowExercise(run, 1, t, h).error, score[t].last)
      assert.ok(windowExercise(run, 21, t, h).value > run.last[0])
    }
  }
  assert.deepEqual(before, run)
  assert.equal(best({ last: 0, chronos: 0, twin: 0 }), 'last')
})
test('invalid, incomplete and mispaired raw series cannot be scored', () => {
  assert.throws(() => pair(traces.slice(1), predictions))
  assert.throws(() => pair(traces, predictions.toReversed()))
  assert.throws(() => pair(traces, predictions.with(1, predictions[0])))
  assert.throws(() => pair(traces.with(0, { ...traces[0], past: [1] }), predictions))
  assert.throws(() => pair(traces, predictions.with(0, { ...predictions[0], p50: Array(60).fill(NaN) })))
})
test('shared URLs restore only supported settings', () => {
  const parse = (s) => readSettings(new URLSearchParams(s))
  assert.deepEqual(parse('scenario=nominal&seed=100&target=process&lang=tr&horizon=10'), {
    scenario: 'nominal',
    seed: 100,
    target: 'process',
    lang: 'tr',
    horizon: 10,
  })
  assert.deepEqual(parse('lang=fr&scenario=__proto__&seed=2.7&target=past&horizon=0'), parse(''))
})
