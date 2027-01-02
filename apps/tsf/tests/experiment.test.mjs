import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import {
  pair,
  best,
  compare,
  scenarios,
  methods,
  scopes,
  included,
  horizons,
  targets,
  readSettings,
  windowExercise,
} from '../src/experiment.ts'

const json = (path) => JSON.parse(readFileSync(path))
const traces = json('public/p101/traces.json')
const predictions = json('public/p101/predictions.json')
const expected = json('experiment/summary.json')
const timesfm = json('public/p101/timesfm.json')
const moirai = json('public/p101/moirai.json')
const data = pair(traces, predictions, timesfm, moirai)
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
    const result = compare(runs, 60, 'original')
    assert.equal(result.changes.length, { bias: 100, resistance: 0, mismatch: 1, nominal: 22 }[id])
    assert.equal(result.changes.length, expected[id].changed_best)
    for (const t of targets) {
      for (const m of included.original) {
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
    } = compare(runs, h, 'all')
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
  const tie = Object.fromEntries(methods.map((m) => [m, 0]))
  assert.equal(best(tie, 'original'), 'last')
  assert.equal(best(tie, 'all'), 'last')
  assert.equal(best(tie, 'models'), 'chronos')
})
test('invalid, incomplete and mispaired raw series cannot be scored', () => {
  const check = (rows, preds) => pair(rows, preds, timesfm, moirai)
  assert.throws(() => check(traces.slice(1), predictions))
  assert.throws(() => check(traces, predictions.toReversed()))
  assert.throws(() => check(traces, predictions.with(1, predictions[0])))
  assert.throws(() => check(traces.with(0, { ...traces[0], past: [1] }), predictions))
  assert.throws(() => check(traces, predictions.with(0, { ...predictions[0], p50: Array(60).fill(NaN) })))
  assert.throws(() => pair(traces, predictions, moirai, timesfm))
  assert.throws(() => pair(traces, predictions, timesfm, { ...moirai, revision: 'stale' }))
  for (const bad of [[], timesfm.runs.toReversed(), timesfm.runs.with(0, { ...timesfm.runs[0], p50: [0] })]) {
    assert.throws(() => pair(traces, predictions, { ...timesfm, runs: bad }, moirai))
    assert.throws(() => pair(traces, predictions, timesfm, { ...moirai, runs: bad }))
  }
})
test('shared URLs restore only supported settings', () => {
  const parse = (s) => readSettings(new URLSearchParams(s))
  assert.deepEqual(parse('scenario=nominal&seed=100&target=process&lang=tr&horizon=10'), {
    scope: 'all',
    scenario: 'nominal',
    seed: 100,
    target: 'process',
    lang: 'tr',
    horizon: 10,
  })
  assert.deepEqual(
    parse('scope=constructor&lang=fr&scenario=__proto__&seed=2.7&target=past&horizon=0'),
    parse(''),
  )
})

test('unaltered traces and 72,000 locally reproduced medians', () => {
  for (const [file, digest] of Object.entries({
    traces: 'c73874ceddd55bfde9219933ac32e13252dfce3cce5dc714e9fb131e3ceb12b3',
    predictions: '0904c0c22ffd50db03c3f1aa2306e16338e8c31982a6f87baa572dbef7bd33c4',
    timesfm: '361864f178c2ad565d8cd3e2b059e175550760b6ffb7e2bd821bb66ecaaf56d5',
    moirai: '190fbb4d31e12741bef92c5fc472c5d70501e637400d72e9a232d5c7c4f63ace',
  })) {
    assert.equal(
      createHash('sha256')
        .update(readFileSync('public/p101/' + file + '.json'))
        .digest('hex'),
      digest,
    )
  }
})

// Reference values from experiment/compare.py, in scenario and model order.
const changes = {
  models: { 10: [100, 1, 4, 42], 30: [100, 0, 0, 37], 60: [100, 0, 1, 27] },
  all: { 10: [100, 1, 7, 55], 30: [100, 0, 2, 46], 60: [100, 0, 1, 32] },
  original: { 10: [100, 0, 8, 37], 30: [100, 0, 2, 36], 60: [100, 0, 1, 22] },
}
const reference = {
  bias: [
    [2.038481, 1.352961, 0.74997],
    [3.966191, 4.663351, 6.116561],
  ],
  resistance: [
    [1.528324, 5.092812, 3.222926],
    [1.523879, 5.091905, 3.221292],
  ],
  mismatch: [
    [1.308201, 2.214447, 2.023105],
    [1.305053, 2.213619, 2.023048],
  ],
  nominal: [
    [0.09511, 0.09665, 0.134378],
    [0.02802, 0.032718, 0.104406],
  ],
}
for (const scope of scopes) {
  for (const horizon of horizons) {
    test(scope + ' · ' + horizon + ' steps · paired errors, wins and target changes', () => {
      for (const [i, id] of scenarios.entries()) {
        const result = compare(data[id], horizon, scope)
        assert.equal(result.changes.length, changes[scope][horizon][i])
        const winners = {}
        for (const [j, t] of targets.entries()) {
          const counts = Object.fromEntries(methods.map((m) => [m, 0]))
          winners[t] = data[id].map((run, k) => {
            const scores = result.scores[k][t]
            for (const m of methods) {
              const errors = run[t].slice(0, horizon).map((v, n) => Math.abs(v - run[m][n]))
              close(scores[m], errors.reduce((a, b) => a + b) / horizon)
            }
            const first = included[scope].toSorted((a, b) => scores[a] - scores[b])[0]
            counts[first]++
            return first
          })
          assert.deepEqual(result.wins[t], counts)
          if (horizon === 60) {
            assert.deepEqual(
              included.models.map((m) => Number(result.mean[t][m].toFixed(6))),
              reference[id][j],
            )
          }
        }
        assert.deepEqual(
          result.changes,
          data[id].filter((_, n) => winners.sensor[n] !== winners.process[n]).map((r) => r.seed),
        )
        if (id === 'mismatch' && horizon === 60)
          assert.deepEqual(result.changes, [scope === 'models' ? 59 : 45])
      }
    })
  }
}
