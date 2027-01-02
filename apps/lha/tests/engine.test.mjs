import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  steps,
  initial,
  advance,
  simulate,
  policies,
  evaluate,
  restoreRun,
  validSession,
} from '../src/engine.ts'

test('reference runs see the same plant events but have different consequences', () => {
  const direct = simulate(policies.reuse)
  const checked = simulate(policies.check)
  const environment = (log) =>
    log.filter((e) =>
      [
        'observation',
        'hypothesis',
        'replacement',
        'interruption',
        'revision',
        'online',
        'sample',
        'recall',
        'insufficient',
      ].includes(e.name),
    )
  assert.deepEqual(environment(direct), environment(checked))
  assert.deepEqual(evaluate(direct), {
    stale: 2,
    duplicates: 1,
    lost: 1,
    resumed: 0,
    verified: 0,
    human: 0,
    additional: 0,
    unsupported: 1,
  })
  assert.deepEqual(evaluate(checked), {
    stale: 0,
    duplicates: 0,
    lost: 0,
    resumed: 1,
    verified: 2,
    human: 1,
    additional: 0,
    unsupported: 0,
  })
})

test('all choice sequences retain the correct task, duplicate, evidence and escalation history', () => {
  const runs = steps.reduce(
    (paths, step) => paths.flatMap((path) => step.options.map((id) => [...path, id])),
    [[]],
  )
  assert.equal(runs.length, 144)
  for (const run of runs) {
    let session = initial
    for (const draft of run) {
      const paused = { ...session, draft, paused: true }
      assert.equal(validSession(paused), true)
      assert.deepEqual(advance(paused), paused)
      const saved = JSON.parse(JSON.stringify(paused))
      session = advance({ ...saved, paused: false })
      assert.equal(validSession(session), true)
    }
    const [memory, checkpoint, resume, identity, procedure, decision] = run
    const log = simulate(session.choices)
    assert.deepEqual(simulate(run), log)
    const result = evaluate(log)
    assert.equal(
      result.duplicates,
      Number(resume === 'repeat' || (resume === 'restore' && checkpoint === 'status')),
    )
    assert.equal(result.lost, Number(memory === 'brief' || resume === 'skip'))
    assert.equal(
      result.resumed,
      Number(memory === 'record' && checkpoint === 'ledger' && resume === 'restore'),
    )
    assert.equal(result.stale, Number(identity === 'note') + Number(procedure === 'cached'))
    assert.equal(result.verified + result.stale, 2)
    assert.equal(result.human, Number(decision === 'review'))
    assert.equal(result.additional, Number(decision === 'measure'))
    assert.equal(result.unsupported, Number(decision === 'close'))
    assert.equal(advance(session), session)
    assert.deepEqual([...new Set(log.map((e) => e.shift))], [1, 2, 3])
  }
})

test('retrieval is not reuse, and metrics depend only on events already present', () => {
  const recalled = simulate(policies.reuse.slice(0, 3))
  assert.equal(recalled.at(-1).name, 'recall')
  assert.equal(evaluate(recalled).stale, 0)
  assert.equal(evaluate(recalled.filter((e) => e.name !== 'register')).duplicates, 0)
  assert.equal(evaluate(simulate(policies.check).filter((e) => e.name !== 'insufficient')).human, 0)
  assert.equal(
    simulate(['record', 'status', 'restore']).some((e) => e.name === 'fallback'),
    true,
  )
  assert.equal(
    simulate(['brief', 'ledger', 'restore']).some((e) => e.name === 'noTask'),
    true,
  )
})

test('invalid, out of order and outdated saved states cannot enter the experiment', () => {
  for (const value of [
    null,
    {},
    [],
    { ...initial, draft: 'lookup' },
    { ...initial, choices: ['status'] },
    { ...initial, choices: ['record'], draft: 'brief' },
    { ...initial, choices: policies.check },
    { ...initial, choices: [...policies.check, 'skip'], draft: null },
  ])
    assert.equal(validSession(value), false)
})

test('restore the selected log and event, keeping old runs and ignoring damaged replay data', () => {
  const done = { choices: [...policies.check], draft: null, paused: false }
  assert.deepEqual(restoreRun(done), done)
  assert.equal(restoreRun({ ...done, choices: ['invalid'] }), null)
  assert.deepEqual(restoreRun({ ...initial, replay: { trace: 1, index: 1 } }), initial)
  for (const [trace, choices] of [done.choices, policies.reuse, policies.check].entries()) {
    const last = simulate(choices).length - 1
    const saved = { ...done, replay: { trace, index: last } }
    assert.deepEqual(restoreRun(saved), saved)
    assert.deepEqual(restoreRun({ ...done, replay: { trace, index: last + 1 } }), done)
  }
  for (const replay of [
    null,
    2,
    { trace: 4, index: 0 },
    { trace: 1.5, index: 0 },
    { trace: 0, index: -1 },
    { trace: 0, index: '2' },
  ]) {
    assert.deepEqual(restoreRun({ ...done, replay }), done)
  }
})
