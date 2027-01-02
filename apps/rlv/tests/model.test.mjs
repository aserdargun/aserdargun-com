import test from 'node:test'
import assert from 'node:assert/strict'
import runs from '../experiment/traces.json' with { type: 'json' }
import predictions from '../experiment/predictions.json' with { type: 'json' }
import reference from '../experiment/summary.json' with { type: 'json' }
import {
  accuracy,
  audit,
  candidates,
  checks,
  defaults,
  expectation,
  failure,
  fullSupport,
  mae,
  methods,
  outcomes,
  policy,
  rank,
  scenarios,
  score,
  supports,
} from '../src/model.ts'
const inputs = (i) => ({ past: runs[i].past, chronos: predictions[i].p50, twin: runs[i].twin })
const fixed = (i = 0, settings = defaults) => score(candidates(inputs(i), settings), runs[i].sensor, settings)
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, [a, b].join(' vs '))

test('every forecast and reference change reproduces the package across 400 paired runs', () => {
  assert.equal(runs.length, 400)
  assert.equal(predictions.length, 400)
  for (const scenario of scenarios) {
    const accum = { sensor: [0, 0, 0], process: [0, 0, 0] }
    const wins = { sensor: {}, process: {} }
    const seeds = []
    let changes = 0
    runs.forEach((run, i) => {
      if (run.id !== scenario) return
      assert.equal(predictions[i].id, scenario)
      assert.equal(predictions[i].seed, run.seed)
      seeds.push(run.seed)
      const answers = candidates(inputs(i), defaults)
      assert.equal(answers.length, 6)
      const best = Object.keys(accum).map((k) => {
        const errors = methods.map((m, j) => {
          const accept = answers[2 * j],
            ask = answers[2 * j + 1]
          assert.equal(accept.forecast, ask.forecast)
          assert.equal(accept.method, m)
          const error = mae(accept.forecast, run[k])
          accum[k][j] += error / 100
          return error
        })
        const winner = methods[errors.indexOf(Math.min(...errors))]
        wins[k][winner] = (wins[k][winner] || 0) + 1
        return winner
      })
      if (best[0] !== best[1]) changes++
    })
    assert.deepEqual(
      seeds,
      Array.from({ length: 100 }, (_, i) => i + 1),
    )
    assert.equal(changes, reference[scenario].changed_best)
    assert.deepEqual(wins, reference[scenario].wins)
    for (const k in accum) methods.forEach((m, i) => close(accum[k][i], reference[scenario].mae[k][m]))
  }
})
test('no hidden label, future observation or answer key affects the decision pool or leaks into a verifier', () => {
  const forbidden = {
    get process() {
      throw Error('leak')
    },
    get sensor() {
      throw Error('leak')
    },
    get id() {
      throw Error('leak')
    },
  }
  const answers = candidates(Object.assign(Object.create(forbidden), inputs(0)), defaults)
  assert.deepEqual(answers, candidates(inputs(0), defaults))
  assert.equal(
    answers[0].forecast.every((x) => x === runs[0].past[20]),
    true,
  )
  const graded = score(answers, runs[0].sensor, defaults)
  const saved = structuredClone(graded)
  assert.notDeepEqual(audit(answers, runs[0].process), audit(answers, runs[0].sensor))
  assert.deepEqual(graded, saved)
  assert.notDeepEqual(graded, score(answers, runs[0].process, defaults))
})
test('bounded MAE, finite vectors, freshness edge and exact acceptance boundary', () => {
  assert.deepEqual([0, 2.5, 5, 15].map(accuracy), [1, 0.5, 0, 0])
  assert.equal(failure(false, 1), 'correct')
  assert.equal(failure(false, 1.00001), 'falseAccept')
  assert.equal(failure(true, 1), 'unnecessary')
  assert.equal(failure(true, 2), 'needed')
  for (const invalid of [NaN, Infinity, -1]) assert.throws(() => accuracy(invalid))
  for (const invalid of [NaN, Infinity, -1, 101])
    assert.throws(() => fixed(0, { ...defaults, evidence: invalid }))
  assert.throws(() => mae([1], [1]))
  assert.throws(() => mae(Array(60).fill(NaN), runs[0].sensor))
  assert.throws(() => candidates({ ...inputs(0), past: [] }, defaults))
  assert.deepEqual(supports({ ...fullSupport, age: 2 }), [true, true, true])
  assert.deepEqual(supports({ ...fullSupport, age: 3 }), [true, false, true])
  assert.throws(() => supports({ ...fullSupport, age: -1 }))
})
test('scores, ranks and the meaning of a tie are explicit for seed 1', () => {
  const rows = fixed()
  assert.deepEqual(
    rows.map((r) => [r.a, r.b]),
    [
      [97.27, 47.05],
      [97.27, 86.05],
      [57.68, 33.19],
      [57.68, 72.19],
      [0, 13],
      [0, 52],
    ],
  )
  assert.deepEqual(
    rows.map((_, i) => rank(rows, i, 'a')),
    [1, 1, 3, 3, 5, 5],
  )
  assert.deepEqual(
    rows.map((_, i) => rank(rows, i, 'b')),
    [4, 1, 5, 2, 6, 3],
  )
  assert.deepEqual(
    audit(rows, runs[0].process).map((r) => r.verdict),
    ['falseAccept', 'needed', 'falseAccept', 'needed', 'correct', 'unnecessary'],
  )
  assert.deepEqual(rows[0].votes, [1, 1, 0])
  const majority = fixed(0, { ...defaults, decision: 0 })
  assert.ok(majority[0].b > majority[1].b)
})
test('separate checks, conflicting votes, stale or copied evidence, always asking and zero weights', () => {
  for (const named of [true, false])
    for (const age of [0, 2, 3, 20])
      for (const check of checks) {
        const s = { ...defaults, named, age, check }
        const rows = fixed(0, s)
        const enough = named && age <= 2 && check === 'agree'
        assert.equal(rows[0].b > rows[1].b, enough)
        assert.equal(rows[0].a, 97.27)
        assert.equal(rows[0].a, rows[1].a)
        assert.deepEqual(rows[0].votes, [+named, +(age <= 2), +(check === 'agree')])
        for (const evidence of [0, 15, 75, 100])
          for (const decision of [0, 45, 100]) {
            for (const r of fixed(0, { ...s, evidence, decision })) {
              assert.ok(r.b >= 0 && r.b <= 100)
              if (!evidence) assert.equal(r.a, r.b)
              if (evidence === 100 && decision === 100) assert.equal(r.b, 100 * Number(enough !== r.ask))
            }
          }
      }
})
test('uniform start, unchanged ties, normalized policies and no automatic B advantage', () => {
  const losses = []
  for (const i of [0, 300]) {
    const rows = fixed(i)
    const outcomesFor = (k, n) => outcomes([audit(rows, runs[i].process)], policy(rows, k, n), 25)
    assert.deepEqual(policy(rows, 'a', 0), Array(6).fill(1 / 6))
    assert.deepEqual(outcomesFor('a', 0), outcomesFor('b', 0))
    for (const k of ['a', 'b'])
      for (const n of [1, 4, 20]) {
        close(expectation(policy(rows, k, n), Array(6).fill(1)), 1)
        close(outcomesFor('a', n).ask, 0.5)
        assert.ok(outcomesFor('b', n).ask > 0.5)
      }
    losses.push(outcomesFor('a', 4).loss - outcomesFor('b', 4).loss)
  }
  assert.ok(losses[0] > 0 && losses[1] < 0)
  assert.throws(() => policy(fixed(), 'b', -1))
  const asks = [0, 1, 0, 0, 0, 0],
    results = [audit(fixed(), runs[0].process)]
  assert.equal(outcomes(results, asks, 0).loss, 0)
  assert.equal(outcomes(results, asks, 100).loss, 1)
})
