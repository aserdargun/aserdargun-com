export const scenarios = ['bias', 'nominal', 'resistance', 'mismatch'] as const
export const methods = ['last', 'chronos', 'twin'] as const
export const checks = ['agree', 'conflict', 'copy', 'missing'] as const
export const rules = ['a', 'b'] as const
export type Rule = (typeof rules)[number]
export type Method = (typeof methods)[number]
export type Inputs = { past: number[]; chronos: number[]; twin: number[] }
export type Evidence = { named: boolean; age: number; check: (typeof checks)[number] }
export type Weights = { evidence: number; decision: number }
export type Settings = Evidence & Weights & { scenario: (typeof scenarios)[number]; seed: number }
export const defaults: Settings = {
  scenario: 'bias',
  seed: 1,
  named: true,
  age: 1,
  check: 'conflict',
  evidence: 65,
  decision: 70,
}
export const fullSupport: Evidence = { named: true, age: 1, check: 'agree' }
export const maxAge = 2
export const errorScale = 5
export const passMark = 70
export const tolerance = 1
export const keyFor = (s: Settings) => s.scenario + '/' + s.seed
export const percent = (fraction: number) => Math.round(fraction * 10000) / 100

function vector(xs: number[], length: number) {
  if (xs.length !== length || !xs.every(Number.isFinite)) throw Error('Invalid P-101 flow vector')
  return xs
}

export function mae(forecast: number[], reference: number[]) {
  vector(forecast, 60)
  vector(reference, 60)
  return forecast.reduce((sum, value, i) => sum + Math.abs(value - reference[i]), 0) / 60
}

export function supports({ named, age, check }: Evidence) {
  if (!Number.isInteger(age) || age < 0 || age > 20 || !checks.includes(check) || typeof named !== 'boolean')
    throw Error('Invalid evidence')
  return [named, age <= maxAge, check === 'agree']
}

// At t=20 every candidate sees the same record. The ID, hidden scenario,
// future observations, weights and process key are deliberately absent.
export function candidates({ past, chronos, twin }: Inputs, evidence: Evidence) {
  vector(past, 21)
  const forecasts = {
    last: Array<number>(60).fill(past[20]),
    chronos: vector(chronos, 60),
    twin: vector(twin, 60),
  }
  const flags = supports(evidence)
  return methods.flatMap((method) =>
    [false, true].map((ask) => ({
      method,
      ask,
      forecast: forecasts[method],
      flags,
    })),
  )
}

export type Candidate = ReturnType<typeof candidates>[number]

export function accuracy(error: number) {
  if (!Number.isFinite(error) || error < 0) throw Error('Invalid MAE')
  return Math.max(0, 1 - error / errorScale)
}

// Only the verifier sees t=21…80 sensor values. Weights and thresholds
// belong to this exercise. Both verifiers grade exactly the same answers.
export function score(answers: Candidate[], sensor: number[], { evidence, decision }: Weights) {
  if (![evidence, decision].every((w) => Number.isFinite(w) && w >= 0 && w <= 100))
    throw Error('Invalid weight')
  const w = evidence / 100,
    d = decision / 100
  return answers.map((answer) => {
    const error = mae(answer.forecast, sensor)
    const a = accuracy(error)
    const votes = answer.flags.map((ok) => Number(ok !== answer.ask))
    const fit = Number(answer.flags.every(Boolean) !== answer.ask)
    const components = [(1 - w) * a, ...votes.map((v) => (w * (1 - d) * v) / 3), w * d * fit]
    return {
      ...answer,
      error,
      votes,
      fit,
      components,
      a: percent(a),
      b: percent(components.reduce((sum, x) => sum + x, 0)),
    }
  })
}
export type Row = ReturnType<typeof score>[number]
export function rank(rows: Row[], index: number, rule: Rule) {
  return 1 + rows.filter((r) => r[rule] > rows[index][rule]).length
}

// Exponential reweighting from a uniform distribution, evaluated in closed
// form after n rounds. No sampling, tie breaker, or claim of GRPO training.
export function policy(rows: Row[], rule: Rule, rounds: number) {
  if (!Number.isInteger(rounds) || rounds < 0 || rounds > 20) throw Error('Invalid round')
  const weights = rows.map((row) => Math.exp((rounds * row[rule]) / 100))
  const sum = weights.reduce((s, x) => s + x, 0)
  return weights.map((x) => x / sum)
}
export function expectation(probabilities: number[], values: number[]) {
  if (probabilities.length !== values.length) throw Error('Unpaired responses')
  return probabilities.reduce((sum, p, i) => sum + p * values[i], 0)
}

export function failure(ask: boolean, error: number): 'correct' | 'falseAccept' | 'needed' | 'unnecessary' {
  if (ask) return error > tolerance ? 'needed' : 'unnecessary'
  return error > tolerance ? 'falseAccept' : 'correct'
}

// Outcome evaluation has no access to verifier scores or evidence flags.
export function audit(answers: Candidate[], processFlow: number[]) {
  return answers.map(({ ask, forecast }) => {
    const error = mae(forecast, processFlow)
    return { error, verdict: failure(ask, error) }
  })
}
export type Result = ReturnType<typeof audit>[number]

export function outcomes(runs: Result[][], probabilities: number[], cost: number) {
  const rate = (verdict: Result['verdict']) =>
    runs.reduce(
      (sum, run) =>
        sum +
        expectation(
          probabilities,
          run.map((r) => Number(r.verdict === verdict)),
        ),
      0,
    ) / runs.length
  const correct = rate('correct'),
    falseAccept = rate('falseAccept'),
    needed = rate('needed'),
    unnecessary = rate('unnecessary')
  const ask = needed + unnecessary
  return { correct, falseAccept, needed, unnecessary, ask, loss: falseAccept + (ask * cost) / 100 }
}
