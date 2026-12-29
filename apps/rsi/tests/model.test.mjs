import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  training,
  examples,
  miss,
  score,
  run,
  propose,
  startState,
  rounds,
  calibration,
  unseen,
  review,
} from '../src/model.ts'
test('15 mm belongs in the large bin', () => {
  assert.equal(miss({ actual: 15, measured: 15 }, 15), false)
  assert.equal(miss({ actual: 15, measured: 14 }, 15), true)
  assert.equal(score(examples, 15), 10)
  assert.equal(score(examples, 13), 8)
})
test('same number of proposed settings per round', () => {
  for (const adaptive of [true, false]) {
    const history = run(adaptive)
    assert.equal(history.length, rounds + 1)
    history.slice(0, -1).forEach((p, i) => {
      const r = propose(p, adaptive)
      assert.equal(r.candidates.length, 4)
      assert.deepEqual(r.next, history[i + 1])
      assert.ok(score(training, r.next.threshold) >= r.initial)
    })
  }
})
test('accepted generator affects the following proposal', () => {
  const hist = run(true)
  assert.deepEqual(
    hist.map((p) => p.threshold),
    [4, 12, 16, 16, 15],
  )
  assert.deepEqual(
    hist.map((p) => p.step),
    [8, 8, 4, 2, 1],
  )
  assert.equal(run(false).at(-1).threshold, 12)
  assert.deepEqual(
    propose(hist[3], true).candidates.map((c) => c.threshold),
    [18, 14, 17, 15],
  )
  assert.deepEqual(startState, { threshold: 4, step: 8 })
})
test('a tie keeps the threshold and shrinks only the adaptive search', () => {
  const p = { threshold: 16, step: 4 }
  assert.deepEqual(propose(p, true).next, { threshold: 16, step: 2 })
  assert.deepEqual(propose(p, false).next, p)
})
test('search depends on the current state, no scripted answer', () => {
  assert.equal(run(false, 1, { threshold: 17, step: 2 })[1].threshold, 15)
  assert.equal(run(true, 1, { threshold: 22, step: 7 })[1].threshold, 15)
})
test('counterexample to proxy optimisation', () => {
  assert.deepEqual(review(18), [
    { threshold: 15, dev: 7, test: 10 },
    { threshold: 18, dev: 10, test: 7 },
  ])
  assert.equal(review(15)[0].test, review(15)[1].test)
  assert.equal(
    calibration.some((a) => unseen.some((b) => a.actual === b.actual)),
    false,
  )
})
