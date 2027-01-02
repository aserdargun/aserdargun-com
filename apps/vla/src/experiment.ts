import { decide, finished, last, match } from './policy.ts'
import type { Action, Camera, Frame, Log, Port, Slot, Step, Strategy, Task } from './policy.ts'

export type Mask = 'clear' | 'front' | 'both'
export type Scene = {
  mask: Mask
  instruments: Record<Slot, { port: Port; bar: number }>
}

export function scene(mask: Mask, swapped: boolean): Scene {
  const suction = { port: 'suction', bar: 1.2 } as const
  const discharge = { port: 'discharge', bar: 2.8 } as const
  return { mask, instruments: swapped ? { A: discharge, B: suction } : { A: suction, B: discharge } }
}

// These angles drive the SVG and the simulated close-up sensor. Unzoomed needles
// are painted for the visitor, but no numeric measurement goes to the policy.
export function angle(world: Scene, slot: Slot) {
  return -135 + (world.instruments[slot].bar / 4) * 270
}

function observe(world: Scene, camera: Camera, focus: Slot | null = null): Frame {
  const visible = !focus && (world.mask === 'clear' || (camera === 'side' && world.mask === 'front'))
  return {
    camera,
    labels: visible ? { A: world.instruments.A.port, B: world.instruments.B.port } : { A: null, B: null },
    close: focus && { slot: focus, degrees: angle(world, focus) },
  }
}

export function start(world: Scene, task: Task): Log {
  return [{ action: { kind: 'start' }, task, frame: observe(world, 'front'), marked: null, reading: null }]
}

export function advance(world: Scene, log: Log, action: Action): Log {
  if (finished(log)) return log
  const before = last(log)
  const next = { ...before, action }
  const { marked, frame, task } = before
  switch (action.kind) {
    case 'start':
      return log
    case 'look':
      if (action.camera === frame.camera && !frame.close) return log
      next.frame = observe(world, action.camera)
      next.marked = null
      next.reading = null
      break
    case 'ask':
      if (task !== 'unspecified' || before.action.kind === 'ask') return log
      break
    case 'clarify':
      if (before.action.kind !== 'ask') return log
      next.task = action.port
      break
    case 'mark':
      if (task === 'unspecified' || frame.close || marked === action.slot) return log
      next.marked = action.slot
      break
    case 'zoom':
      if (!marked || frame.close) return log
      next.frame = observe(world, frame.camera, marked)
      break
    case 'read':
      if (
        !frame.close ||
        before.reading !== null ||
        !Number.isFinite(action.bar) ||
        action.bar < 0 ||
        action.bar > 4
      )
        return log
      next.reading = action.bar
      break
    case 'verify':
      if (!marked || before.reading === null) return log
      break
    case 'stop':
      break
  }
  return [...log, next]
}

export function simulate(world: Scene, initial: Step, strategy: Strategy, answer?: Port): Log {
  let log: Log = [initial]
  while (!finished(log)) {
    const action = decide(log, strategy) ?? (answer && { kind: 'clarify', port: answer })
    if (!action) break
    const next = advance(world, log, action)
    if (next === log || next.length > 10) throw new Error('Invalid policy transition')
    log = next
  }
  return log
}

export function pair(world: Scene, log: Log) {
  const answer = log.find((s) => s.action.kind === 'clarify')?.action
  const port = answer?.kind === 'clarify' ? answer.port : undefined
  return {
    immediate: simulate(world, log[0], 'immediate', port),
    inspect: simulate(world, log[0], 'inspect', port),
  }
}

// Only a submitted reading is graded against the hidden key. A lucky guess stays
// a guess, and a correct dial reading does not imply correct target selection.
export function score(world: Scene, log: Log) {
  const end = last(log)
  const submitted = end.action.kind === 'verify' && end.marked !== null
  const selected = submitted ? end.marked : null
  const dial = selected && world.instruments[selected]
  const mark = log.findLast((step) => step.action.kind === 'mark')
  const uncertain = !!(selected && mark && !match(mark))
  const stopped = end.action.kind === 'stop'
  const evidence = log.some((step) => match({ ...step, task: end.task }))
  return {
    selected,
    target: dial ? dial.port === end.task : null,
    reading: dial ? end.reading === dial.bar : null,
    expected: dial?.bar ?? null,
    uncertain,
    wrongWhenUncertain: uncertain && dial?.port !== end.task,
    unnecessaryStop: stopped && evidence,
    views: log.filter((s) => s.action.kind === 'look').length,
    zooms: log.filter((s) => s.action.kind === 'zoom').length,
  }
}
