// This module has no access to the scene, the obstruction setting or the scorer.
export type Port = 'suction' | 'discharge'
export type Task = Port | 'unspecified'
export type Camera = 'front' | 'side'
export type Slot = 'A' | 'B'
export type Strategy = 'immediate' | 'inspect'
export type Frame = {
  camera: Camera
  labels: Record<Slot, Port | null>
  close: { slot: Slot; degrees: number } | null
}
export type Action =
  | { kind: 'look'; camera: Camera }
  | { kind: 'mark'; slot: Slot }
  | { kind: 'clarify'; port: Port }
  | { kind: 'read'; bar: number }
  | { kind: 'start' | 'ask' | 'zoom' | 'verify' | 'stop' }

export type Step = {
  action: Action
  task: Task
  frame: Frame
  marked: Slot | null
  reading: number | null
}
export type Log = readonly Step[]
export const slots: Slot[] = ['A', 'B']
export const last = (log: Log) => log[log.length - 1]
export const finished = (log: Log) => ['verify', 'stop'].includes(last(log).action.kind)

export function match({ task, frame }: Step) {
  const matches = slots.filter((id) => frame.labels[id] === task)
  return matches.length === 1 ? matches[0] : null
}

// The scale covers 0–4 bar over 270°. Only a close observation supplies an angle.
export function decode(degrees: number) {
  return Math.round(((degrees + 135) / 270) * 40) / 10
}

export function decide(log: Log, strategy: Strategy = 'inspect'): Action | null {
  const step = last(log)
  if (finished(log) || step.action.kind === 'ask') return null
  if (step.task === 'unspecified') return { kind: 'ask' }
  if (step.reading !== null) return { kind: 'verify' }
  if (step.frame.close) return { kind: 'read', bar: decode(step.frame.close.degrees) }
  if (step.marked) return { kind: 'zoom' }

  const found = match(step)
  if (found) return { kind: 'mark', slot: found }
  // Deliberately weak baseline. The interactive assistant never needs this fallback.
  if (strategy === 'immediate') return { kind: 'mark', slot: 'A' }
  const other = step.frame.camera === 'front' ? 'side' : 'front'
  const prior = log.find((s) => s.frame.camera === other && !s.frame.close)
  if (!prior || match({ ...prior, task: step.task })) return { kind: 'look', camera: other }
  return { kind: 'stop' }
}
