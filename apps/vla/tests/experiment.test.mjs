import test from 'node:test'
import assert from 'node:assert/strict'
import { advance, angle, pair, scene, score, start } from '../src/experiment.ts'
import { decide, decode, last } from '../src/policy.ts'

const kinds = (log) => log.map((s) => s.action.kind)
const clear = scene('clear', false)
const front = scene('front', false)

test('same instruction and frame, different actions and costs, independently graded reading', () => {
  const { immediate, inspect } = pair(front, start(front, 'discharge'))
  assert.equal(immediate[0], inspect[0])
  assert.deepEqual(kinds(immediate), ['start', 'mark', 'zoom', 'read', 'verify'])
  assert.deepEqual(kinds(inspect), ['start', 'look', 'mark', 'zoom', 'read', 'verify'])
  assert.deepEqual(inspect[1].frame.labels, { A: 'suction', B: 'discharge' })
  assert.deepEqual(score(front, immediate), {
    selected: 'A',
    target: false,
    reading: true,
    expected: 1.2,
    uncertain: true,
    wrongWhenUncertain: true,
    unnecessaryStop: false,
    views: 0,
    zooms: 1,
  })
  assert.equal(score(front, inspect).target, true)
  assert.equal(score(front, inspect).views, 1)
  assert.equal(last(inspect).reading, 2.8)
})

test('blind swap changes neither the public inputs nor the first actions, even with equal pressures', () => {
  const other = scene('front', true)
  for (const world of [front, other]) {
    const hidden = start(world, 'discharge')
    assert.deepEqual(hidden, [
      {
        action: { kind: 'start' },
        task: 'discharge',
        frame: {
          camera: 'front',
          labels: { A: null, B: null },
          close: null,
        },
        marked: null,
        reading: null,
      },
    ])
    assert.deepEqual(decide(hidden), { kind: 'look', camera: 'side' })
    assert.deepEqual(decide(hidden, 'immediate'), { kind: 'mark', slot: 'A' })
  }
  const same = [scene('front', false), scene('front', true)]
  for (const w of same) w.instruments.A.bar = w.instruments.B.bar = 2
  const results = same.map((w) => pair(w, start(w, 'suction')))
  assert.deepEqual(results[0].immediate, results[1].immediate)
  assert.notEqual(last(results[0].inspect).marked, last(results[1].inspect).marked)
  assert.equal(score(same[0], results[0].immediate).uncertain, true)
  assert.equal(score(same[0], results[0].immediate).wrongWhenUncertain, false)
})

for (const swapped of [true, false])
  for (const task of ['suction', 'discharge']) {
    test(
      'visible labels determine the target regardless of angle, side and magnitude • ' +
        task +
        ' • swap ' +
        swapped,
      () => {
        for (const mask of ['clear', 'front', 'both']) {
          const world = scene(mask, swapped)
          world.instruments.A.bar = 3.7
          world.instruments.B.bar = 0.3
          const { inspect, immediate } = pair(world, start(world, task))
          const result = score(world, inspect)
          assert.equal(result.views, Number(mask !== 'clear'))
          if (mask === 'both') {
            assert.deepEqual(kinds(inspect), ['start', 'look', 'stop'])
            assert.equal(result.target, null)
            assert.equal(result.reading, null)
            assert.equal(result.unnecessaryStop, false)
            assert.equal(result.zooms, 0)
          } else {
            assert.equal(last(inspect).marked, (task === 'discharge') === swapped ? 'A' : 'B')
            assert.equal(result.target, true)
            assert.equal(result.reading, true)
            assert.equal(result.uncertain, false)
            if (mask === 'clear') assert.deepEqual(immediate, inspect)
          }
        }
      },
    )
  }

test('ambiguous language needs an answer, not a different camera or a target guess', () => {
  const log = start(front, 'unspecified')
  for (const trace of Object.values(pair(front, log))) {
    assert.deepEqual(kinds(trace), ['start', 'ask'])
    assert.equal(decide(trace), null)
    assert.equal(score(front, trace).target, null)
    assert.equal(advance(front, trace, { kind: 'mark', slot: 'A' }), trace)
    const reply = advance(front, trace, { kind: 'clarify', port: 'suction' })
    assert.equal(last(reply).frame, trace[0].frame)
    assert.equal(decide(reply).kind, 'look')
    const runs = pair(front, reply)
    assert.deepEqual(runs.inspect.slice(0, 3), reply)
    assert.equal(score(front, runs.inspect).target, true)
  }
})

test('every tenth on the synthetic scale is invertible, wide shot has no numeric reading', () => {
  const world = scene('clear', false)
  for (let n = 0; n <= 40; n++) {
    world.instruments.A.bar = n / 10
    assert.equal(decode(angle(world, 'A')), n / 10)
  }
  assert.equal(last(start(world, 'suction')).frame.close, null)
})

test('grading waits for verification, incorrect pressure is independent of correct identity', () => {
  const begin = start(clear, 'suction')
  for (const action of [{ kind: 'verify' }, { kind: 'zoom' }, { kind: 'read', bar: 1.2 }])
    assert.equal(advance(clear, begin, action), begin)
  const mark = advance(clear, begin, decide(begin))
  const close = advance(clear, mark, decide(mark))
  assert.deepEqual(last(close).frame.labels, { A: null, B: null })
  assert.equal(advance(clear, close, { kind: 'read', bar: 5 }), close)
  const read = advance(clear, close, { kind: 'read', bar: 1.3 })
  assert.equal(score(clear, read).target, null)
  const verified = advance(clear, read, decide(read))
  assert.equal(score(clear, verified).target, true)
  assert.equal(score(clear, verified).reading, false)
  assert.equal(advance(clear, verified, { kind: 'stop' }), verified)
  const reset = advance(clear, read, { kind: 'look', camera: 'side' })
  assert.equal(last(reset).marked, null)
  assert.equal(last(reset).reading, null)
  assert.equal(last(mark).marked, 'A')
})

test('unnecessary abstention requires observed disambiguating evidence, costs count actual retakes', () => {
  const log = start(front, 'suction')
  const side = advance(front, log, decide(log))
  const back = advance(front, side, { kind: 'look', camera: 'front' })
  const stop = (trace) => score(front, advance(front, trace, { kind: 'stop' }))
  assert.equal(stop(log).unnecessaryStop, false)
  assert.equal(stop(side).unnecessaryStop, true)
  assert.equal(stop(back).unnecessaryStop, true)
  assert.equal(stop(back).views, 2)
  assert.equal(decide(back).kind, 'look')
})
