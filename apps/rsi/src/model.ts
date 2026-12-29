export type Marble = { actual: number; measured: number }
export function tray(from: number, count: number, bias = 0): Marble[] {
  return Array.from({ length: count }, (_, i) => ({ actual: from + i, measured: from + i + bias }))
}
export const examples = tray(10, 10)
export const training = tray(6, 18)
export const calibration = tray(10, 10, 3)
// A second instrument measures in half millimetres. Never used by the proposer.
export const unseen = tray(10.5, 10)
export const large = (diameter: number, threshold = 15) => diameter >= threshold
export function miss(m: Marble, threshold: number) {
  return large(m.actual) !== large(m.measured, threshold)
}
export function score(data: Marble[], threshold: number) {
  return data.reduce((n, m) => n + Number(!miss(m, threshold)), 0)
}
export type Policy = { threshold: number; step: number }
export type Candidate = Policy & { hits: number }
export const startState: Policy = { threshold: 4, step: 8 }
export const rounds = 4
// Each policy has the same four evaluations. Neither policy reads the final examples.
export function propose(policy: Policy, adaptive: boolean) {
  const { step, threshold } = policy
  const half = Math.max(1, Math.floor(step / 2))
  const alternatives = [step, -step, ...(adaptive ? [half, -half] : [2 * step, -2 * step])]
  const candidates = alternatives.map((delta, i) => ({
    threshold: threshold + delta,
    step: adaptive && i >= 2 ? half : step,
    hits: score(training, threshold + delta),
  }))
  const initial = score(training, threshold)
  const best = candidates.reduce((a, b) => (b.hits > a.hits ? b : a))
  // During a stall retain the classifier and narrow the next generator's search.
  const next =
    best.hits > initial
      ? { threshold: best.threshold, step: best.step }
      : { threshold, step: adaptive ? half : step }
  return { candidates, next, initial }
}
export function run(adaptive: boolean, steps = rounds, initial = startState) {
  const history = [initial]
  for (let i = 0; i < steps; i++) history.push(propose(history[i], adaptive).next)
  return history
}
export function review(candidate: number) {
  return [15, candidate].map((threshold) => ({
    threshold,
    dev: score(calibration, threshold),
    test: score(unseen, threshold),
  }))
}
