import test from 'node:test'
import assert from 'node:assert/strict'
import { encode, neighbours, compare, linearCKA, shuffled } from '../src/model.ts'
const x = encode(85),
  b = shuffled.map((i) => x[i])
test('a different feature changes the nearest match', () => {
  assert.equal(neighbours(x, 1)[0][0], 1)
  assert.equal(neighbours(encode(10), 1)[0][0], 2)
})
test('translation, rotation, uniform scaling preserve linear CKA', () => {
  for (const angle of [0, 37, 90, 180, 270, 360]) {
    const y = encode(85, angle).map(([a, b]) => [4 * a - 1, 4 * b + 2])
    assert.ok(Math.abs(linearCKA(x, y) - 1) < 1e-9)
    for (let k = 1; k <= 7; k++) assert.equal(compare(x, y, k).overlap, 1)
  }
})
test('bad pairing lowers alignment, k=n-1 saturates even on mismatched data', () => {
  assert.ok(compare(x, b, 1).overlap < 1)
  assert.ok(linearCKA(x, b) < 0.8)
  assert.equal(compare(x, b, 7).overlap, 1)
  assert.equal(compare(x, b, 7).chance, 1)
})
test('no variation gives no similarity estimate', () =>
  assert.equal(
    linearCKA(
      x,
      x.map(() => [3, 3]),
    ),
    null,
  ))
test('invalid sample counts and k fail closed', () => {
  for (const k of [0, 1.2, 8]) assert.throws(() => neighbours(x, k))
  assert.throws(() => compare(x, b.slice(1), 2))
})
import { ring, ringLab, turn, fit, distance } from '../src/model.ts'
test('ring embedding has zero means and identity second moment', () => {
  for (const i of [0, 1]) {
    assert.ok(Math.abs(ring.reduce((s, p) => s + p[i], 0)) < 1e-10)
    for (const j of [0, 1])
      assert.ok(Math.abs(ring.reduce((s, p) => s + p[i] * p[j], 0) / 8 - Number(i === j)) < 1e-10)
  }
  const loss = ring.reduce((s, p, i) => s + (0.5 * distance(p, ring[(i + 1) % 8]) ** 2) / 8, 0)
  assert.ok(Math.abs(loss - 4 * (1 - (0.5 + 0.5 * Math.cos(Math.PI / 4)))) < 1e-9)
})
test('two anchors recover an orthogonal map including reflections', () => {
  for (const a of [-165, 0, 65, 97])
    for (const flip of [true, false]) {
      const b = ring.map((p) => turn(p, a, flip))
      const f = fit(b.slice(0, 2), ring.slice(0, 2))
      assert.equal(f.mirror, flip)
      b.forEach((p, i) => assert.ok(distance(turn(p, f.angle, f.mirror), ring[i]) < 1e-9))
    }
})
test('held out failure is possible with different pairs or a closed gap', () => {
  assert.ok(ringLab(0, false, 0).rmse > 1)
  for (const mirror of [false, true]) assert.ok(ringLab(0, mirror, null).rmse < 1e-9)
  for (const mode of [1, 2]) {
    const result = ringLab(mode, false, null)
    assert.ok(result.rmse > 1)
    assert.equal(result.gap === 0, mode === 2)
    assert.ok(result.errors.slice(0, 2).every((x) => x < 1e-9))
  }
})
