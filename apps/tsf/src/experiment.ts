export const scenarios = ['bias', 'resistance', 'mismatch', 'nominal'] as const
export const methods = ['last', 'chronos', 'twin'] as const
export const targets = ['sensor', 'process'] as const
export const horizons = [10, 30, 60] as const
export type Scenario = (typeof scenarios)[number]
export type Method = (typeof methods)[number]
export type Target = (typeof targets)[number]
export type Horizon = (typeof horizons)[number]
type Trace = {
  id: Scenario
  seed: number
  past: number[]
  sensor: number[]
  process: number[]
  twin: number[]
}
type Prediction = Pick<Trace, 'id' | 'seed'> & { p50: number[] }
export type Run = Trace & { chronos: number[]; last: number[] }
type Scores = Record<Method, number>
export type Data = Record<Scenario, Run[]>

function series(values: number[], length: number) {
  return Array.isArray(values) && values.length === length && values.every(Number.isFinite)
}

// Reject mismatched files before computing any scores. Each trace and p50
// are paired by both scenario and seed, in the order of the source experiment.
export function pair(traces: Trace[], predictions: Prediction[]): Data {
  const data: Data = { bias: [], resistance: [], mismatch: [], nominal: [] }
  if (traces.length !== 400 || predictions.length !== 400) throw Error('Incomplete experiment')
  traces.forEach((trace, index) => {
    const { id, seed, past, sensor, process, twin } = trace
    const pred = predictions[index]
    if (
      id !== scenarios[Math.floor(index / 100)] ||
      seed !== (index % 100) + 1 ||
      pred.id !== id ||
      pred.seed !== seed ||
      !series(past, 21) ||
      ![sensor, process, twin, pred.p50].every((values) => series(values, 60))
    ) {
      throw Error('Invalid P-101 run ' + index)
    }
    data[id].push({ ...trace, chronos: pred.p50, last: Array(60).fill(past[20]) })
  })
  return data
}

export function mae(prediction: number[], observed: number[], horizon: Horizon) {
  let sum = 0
  for (let i = 0; i < horizon; i++) sum += Math.abs(prediction[i] - observed[i])
  return sum / horizon
}

// Keep the source script's stable order for ties. Round only for display.
export function best(scores: Scores) {
  return methods.reduce((a, b) => (scores[b] < scores[a] ? b : a))
}

function score(run: Run, target: Target, horizon: Horizon) {
  const values = run[target]
  return {
    last: mae(run.last, values, horizon),
    chronos: mae(run.chronos, values, horizon),
    twin: mae(run.twin, values, horizon),
  }
}

const zero = () => ({ last: 0, chronos: 0, twin: 0 })
export function compare(runs: Run[], horizon: Horizon) {
  const mean = { sensor: zero(), process: zero() }
  const wins = { sensor: zero(), process: zero() }
  const changes: number[] = []
  const scores = runs.map((run) => {
    const result = { sensor: score(run, 'sensor', horizon), process: score(run, 'process', horizon) }
    for (const target of targets) {
      for (const method of methods) mean[target][method] += result[target][method] / runs.length
      wins[target][best(result[target])]++
    }
    if (best(result.sensor) !== best(result.process)) changes.push(run.seed)
    return result
  })
  return { scores, mean, wins, changes }
}

// A separate teaching exercise. Never change the model input or include
// the trailing mean in the three-method experiment.
export function windowExercise(run: Run, count: number, target: Target, horizon: Horizon) {
  const history = run.past.slice(-count)
  const value = history.reduce((a, b) => a + b, 0) / history.length
  return { value, error: mae(Array(horizon).fill(value), run[target], horizon) }
}

export function readSettings(query: URLSearchParams) {
  const seed = Number(query.get('seed'))
  return {
    lang: query.get('lang') === 'tr' ? ('tr' as const) : ('en' as const),
    scenario: scenarios.find((id) => id === query.get('scenario')) ?? 'bias',
    target: targets.find((t) => t === query.get('target')) ?? 'sensor',
    seed: Number.isInteger(seed) && seed >= 1 && seed <= 100 ? seed : 1,
    horizon: horizons.find((n) => n === Number(query.get('horizon'))) ?? 60,
  }
}
export type Settings = ReturnType<typeof readSettings>
