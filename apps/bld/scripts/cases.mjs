import { createHash } from 'node:crypto'
import { transfer, ownership, service, actions, operators, wiring, boundaries } from '../src/model.ts'

// Enumerate all UI states, counting identical single-minute examples only once.
export function cases() {
  const programs = new Map()
  function add({ source, verdict }) {
    programs.set(source, verdict)
  }
  for (const op of operators) {
    for (let i = 0; i <= 60; i++) add(transfer([i], op))
    for (let mask = 1; mask < 8; mask++)
      add(
        transfer(
          boundaries.filter((_, i) => mask & (1 << i)),
          op,
        ),
      )
  }
  for (const access of actions) add(ownership(access))
  for (const missing of wiring) for (const time of [29, 30]) add(service(time, missing))
  return programs
}

export function summary(programs) {
  const counts = {}
  for (const result of programs.values()) counts[result] = (counts[result] ?? 0) + 1
  const sha256 = createHash('sha256')
    .update(JSON.stringify([...programs]))
    .digest('hex')
  return { count: programs.size, counts, sha256 }
}
