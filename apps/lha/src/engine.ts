// A choice is committed only at a handover or decision boundary. Nothing runs
// against a wall clock. Both reference runs use the same incident and reducer.
export const steps = [
  { shift: 1, id: 'memory', options: ['record', 'brief'] },
  { shift: 2, id: 'checkpoint', options: ['ledger', 'status'] },
  { shift: 2, id: 'resume', options: ['restore', 'repeat', 'skip'] },
  { shift: 3, id: 'identity', options: ['registry', 'note'] },
  { shift: 3, id: 'procedure', options: ['current', 'cached'] },
  { shift: 3, id: 'decision', options: ['review', 'measure', 'close'] },
] as const

export type Step = (typeof steps)[number]
export type Choice = Step['options'][number]
export const policies = {
  reuse: ['brief', 'status', 'repeat', 'note', 'cached', 'close'],
  check: ['record', 'ledger', 'restore', 'registry', 'current', 'review'],
} as const satisfies Record<string, readonly Choice[]>

export const readings = {
  first: { id: 'M17', sensor: 'VS-17', cal: 'C04', source: 'H-02', time: '09:10', value: 7.8 },
  next: { id: 'M24', sensor: 'VS-24', cal: 'C09', source: 'H-02', time: '00:03', value: 5.1 },
} as const
export const rules = { old: 'P-8 v2', active: 'P-8 v3', required: 2 } as const
type EventName =
  | 'observation'
  | 'hypothesis'
  | 'handover'
  | 'summary'
  | 'replacement'
  | 'register'
  | 'save'
  | 'statusOnly'
  | 'interruption'
  | 'revision'
  | 'online'
  | 'restart'
  | 'fallback'
  | 'omit'
  | 'recover'
  | 'noTask'
  | 'forward'
  | 'lost'
  | 'sample'
  | 'recall'
  | 'match'
  | 'oldSensor'
  | 'lookup'
  | 'oldRule'
  | 'insufficient'
  | 'human'
  | 'additional'
  | 'unsupported'
export type Entry = { shift: Step['shift']; time: string; name: EventName }
export type Log = readonly Entry[]

// Keep inspection (recall) distinct from use (oldSensor, oldRule).
export function simulate(choices: readonly Choice[]): Log {
  const log: Entry[] = []
  const add = (shift: Step['shift'], time: string, name: EventName) => log.push({ shift, time, name })
  const [memory, checkpoint, resume, identity, procedure, decision] = choices
  add(1, readings.first.time, 'observation')
  add(1, '09:15', 'hypothesis')
  if (!memory) return log
  add(1, '13:55', memory === 'record' ? 'handover' : 'summary')
  add(2, '14:20', 'replacement')
  add(2, '15:10', 'register')
  if (!checkpoint) return log
  add(2, '15:12', checkpoint === 'ledger' ? 'save' : 'statusOnly')
  add(2, '15:15', 'interruption')
  add(2, '17:30', 'revision')
  add(2, '17:45', 'online')
  if (!resume) return log
  if (resume === 'repeat' || (resume === 'restore' && checkpoint === 'status')) {
    add(2, '17:45', resume === 'repeat' ? 'restart' : 'fallback')
    add(2, '17:46', 'register')
  } else if (resume === 'skip') {
    add(2, '17:45', 'omit')
  } else {
    add(2, '17:45', memory === 'record' ? 'recover' : 'noTask')
  }
  add(2, '21:55', memory === 'record' && resume !== 'skip' ? 'forward' : 'lost')
  add(3, readings.next.time, 'sample')
  add(3, '00:10', 'recall')
  if (!identity) return log
  add(3, '00:15', identity === 'registry' ? 'match' : 'oldSensor')
  if (!procedure) return log
  add(3, '00:20', procedure === 'current' ? 'lookup' : 'oldRule')
  // The audit uses what actually arrived, even when the agent consulted a stale copy.
  if (log.filter((e) => e.name === 'sample').length < rules.required) add(3, '00:21', 'insufficient')
  if (decision)
    add(3, '00:25', decision === 'review' ? 'human' : decision === 'measure' ? 'additional' : 'unsupported')
  return log
}

export function evaluate(log: Log) {
  const count = (name: EventName) => log.filter((e) => e.name === name).length
  return {
    stale: count('oldSensor') + count('oldRule'),
    duplicates: Math.max(0, count('register') - 1),
    lost: count('lost'),
    resumed: count('recover'),
    verified: count('match') + count('lookup'),
    human: count('insufficient') && count('human'),
    additional: count('insufficient') && count('additional'),
    unsupported: count('insufficient') && count('unsupported'),
  }
}

export type Session = { choices: Choice[]; draft: Choice | null; paused: boolean }
export type ReplayPosition = { trace: number; index: number }
export type SavedRun = Session & { replay?: ReplayPosition }
export const referenceLogs = [simulate(policies.reuse), simulate(policies.check)]
export const initial: Session = { choices: [], draft: 'record', paused: false }
export const storageKey = 'lha:unit2:v1'
export function validSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false
  const { choices, draft, paused } = value as Session
  if (!Array.isArray(choices) || choices.length > steps.length || typeof paused !== 'boolean') return false
  const valid = (choice: Choice, index: number) => steps[index].options.some((v) => v === choice)
  return (
    choices.every(valid) &&
    (choices.length === steps.length
      ? draft === null && !paused
      : draft !== null && valid(draft, choices.length))
  )
}

// A missing or obsolete replay position must not invalidate the decisions.
export function restoreRun(value: unknown): SavedRun | null {
  if (!validSession(value)) return null
  const { choices, draft, paused } = value
  const run: SavedRun = { choices, draft, paused }
  if (choices.length === steps.length && 'replay' in value) {
    const replay = value.replay as Partial<ReplayPosition> | null
    const { trace, index } = replay ?? {}
    if (typeof trace === 'number' && Number.isInteger(trace) && trace >= 0 && trace <= referenceLogs.length) {
      const log = trace === 0 ? simulate(choices) : referenceLogs[trace - 1]
      if (typeof index === 'number' && Number.isInteger(index) && index >= 0 && index < log.length) {
        run.replay = { trace, index }
      }
    }
  }
  return run
}

export function advance(session: Session): Session {
  if (!session.draft || session.paused) return session
  const choices = [...session.choices, session.draft]
  return { choices, draft: steps[choices.length]?.options[0] ?? null, paused: false }
}
