import test from 'node:test'
import assert from 'node:assert/strict'
import { describePatch, estimate, fit, forecast, plan, simulate } from '../src/models.ts'

test('descriptors separate constant light and local detail', () => {
  assert.deepEqual(describePatch([255, 255, 255, 255, 255, 255, 255, 255], 2), [1, 0, 0])
  const [light, red, contrast] = describePatch([255, 0, 0, 255, 0, 0, 0, 255], 2)
  assert.ok(light > 0 && red > 0 && contrast > 0)
})
test('the target never becomes input, including at a boundary', () => {
  const tiles = Array.from({ length: 35 }, () => [0.25, 0.5, 0.75])
  for (const index of [0, 6, 7, 17, 34]) {
    const test = tiles.slice()
    test[index] = [1, 1, 1]
    assert.deepEqual(estimate(test, index), tiles[index])
  }
})
test('predictor and encoder learn together, the teacher follows', () => {
  const data = fit(200)
  const [start, next] = data,
    end = data.at(-1)
  assert.notEqual(next.theta, next.teacher)
  assert.ok(Math.abs(next.teacher - start.teacher) < Math.abs(next.theta - start.theta))
  assert.ok(end.loss < start.loss / 1000)
  assert.ok(Math.abs(end.theta) < 0.001)
  assert.ok(Math.abs(1 - end.w) < 0.01)
  assert.deepEqual(data, fit(200))
})
test('an unseen sudden stop reveals an error even after training', () => {
  const model = fit(200).at(-1)
  const steady = forecast(model, 4, 4, false)
  const changed = forecast(model, 4, 4, true)
  assert.equal(steady.prediction, changed.prediction)
  assert.ok(Math.abs(steady.target - steady.prediction) < 0.1)
  assert.ok(Math.abs(changed.target - changed.prediction) > 3.9)
})
test('planning minimises finite-horizon error and respects world bounds', () => {
  assert.equal(plan(4, 8, 2, 0)[0].action, 2)
  assert.equal(plan(4, 8, 4, 0)[0].action, 1)
  assert.equal(plan(4, 8, 4, 0.5)[0].action, 2)
  assert.equal(simulate(0, -2, 3, 0), 0)
  assert.equal(simulate(9, 2, 3, 0), 10)
})
