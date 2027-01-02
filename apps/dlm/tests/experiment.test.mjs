import test from 'node:test'
import assert from 'node:assert/strict'
import {
  assess,
  autoregressive,
  defaults,
  diffusion,
  fields,
  lastChoice,
  measure,
  propose,
  records,
} from '../src/experiment.ts'

const { prompt } = defaults
test('the prefix decoder has no unit proposal before it writes the equipment token', () => {
  const [start, first, second] = autoregressive(prompt)
  assert.deepEqual(start.pair, {})
  assert.deepEqual(first.proposals, [propose('code', prompt, {})])
  assert.deepEqual(first.pair, { code: 'P-101' })
  assert.deepEqual(second.proposals, [propose('unit', prompt, first.pair)])
  assert.equal(second.proposals[0].confidence, 8 / 11)
  assert.equal(second.pair.unit, 'm³/h')
})

test('same-snapshot proposals, explicit mask and repair have distinct costs', () => {
  const trace = diffusion(defaults)
  const [, mixed, mask, repair] = trace
  assert.deepEqual(
    mixed.proposals,
    fields.map((f) => propose(f, prompt, {})),
  )
  assert.deepEqual(
    mixed.proposals.map((p) => p.confidence),
    [5 / 6, 3 / 5],
  )
  assert.deepEqual(mixed.pair, { code: 'P-101', unit: '°C' })
  assert.deepEqual(assess(mixed.pair, prompt).certain, ['unit'])
  assert.equal(measure(trace.slice(0, 2), prompt).conflicts, 1)
  assert.equal(mask.cleared, 'unit')
  assert.deepEqual(mask.pair, { code: 'P-101' })
  assert.equal(lastChoice(trace.slice(0, 3), 'unit'), undefined)
  assert.equal(measure(trace.slice(0, 3), prompt).steps, 1)
  assert.deepEqual(repair.pair, autoregressive(prompt).at(-1).pair)
  const end = measure(trace, prompt)
  assert.equal(end.status, 'supported')
  assert.equal(end.peak, 1)
  assert.equal(end.steps, 2)
  assert.equal(end.mixedAt, 1)
  assert.deepEqual(end.firstPair, mixed.pair)
})

test('consistency, support and ambiguity are separate', () => {
  const trace = diffusion({ ...defaults, remask: 'code' })
  const result = measure(trace, prompt)
  assert.equal(result.status, 'other')
  assert.equal(result.source.time, '08:15')
  assert.equal(result.conflicts, 2)
  const hidden = { value: 42, time: null }
  for (const row of records) {
    assert.equal(assess(row, hidden).status, 'ambiguous')
    assert.equal(assess(row, hidden).conflicts, 0)
  }
  assert.equal(assess(trace[1].pair, hidden).conflicts, 1)
  assert.deepEqual(assess(trace[1].pair, hidden).certain, [])
})

test('one selection per pass can start on the right, without changing AR order', () => {
  const later = { time: '08:15', value: 42 }
  const trace = diffusion({ ...defaults, parallel: 1, prompt: later })
  assert.deepEqual(trace[1].selected, ['unit'])
  assert.deepEqual(trace[1].pair, { unit: '°C' })
  assert.equal(measure(trace, later).status, 'supported')
  assert.equal(measure(autoregressive(later), later).status, 'other')
})

test('all settings finish, preserve previous frames and count only prediction passes', () => {
  for (const time of [null, '08:00', '08:15']) {
    for (const parallel of [1, 2]) {
      for (const remask of ['off', ...fields]) {
        const options = { prompt: { time, value: 42 }, parallel, remask }
        const trace = diffusion(options)
        assert.deepEqual(trace, diffusion(options))
        const m = measure(trace, options.prompt)
        assert.equal(m.steps, parallel === 2 && remask === 'off' ? 1 : 2)
        assert.equal(m.mixedAt, parallel === 1 ? -1 : 1)
        assert.equal(m.status === 'mixed', m.steps === 1)
        assert.equal(trace.length, 1 + m.steps + (parallel === 2 && remask !== 'off' ? 1 : 0))
        for (const [i, frame] of trace.entries()) {
          assert.ok(frame.selected.length <= parallel)
          for (const p of frame.proposals) {
            assert.deepEqual(p, propose(p.field, options.prompt, trace[i - 1].pair))
            assert.ok(p.confidence > 0.5 && p.confidence < 1)
          }
        }
      }
    }
  }
})
