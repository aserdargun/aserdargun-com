import metadata from '../experiment/models.json' with { type: 'json' }

export const scenarios = ['bias', 'resistance', 'mismatch', 'nominal'] as const
export const models = ['chronos', 'timesfm', 'moirai'] as const
export const methods = ['last', ...models, 'twin'] as const
export const scopes = ['all', 'models', 'original'] as const
export type Scope = (typeof scopes)[number]
export const included: Record<Scope, readonly Method[]> = {
  all: methods,
  models,
  original: ['last', 'chronos', 'twin'],
}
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
type ModelForecasts = { model: string; revision: string; runs: Prediction[] }
export type Run = Trace & Record<Method, number[]>
type Scores = Record<Method, number>
export type Data = Record<Scenario, Run[]>

function series(values: number[], length: number) {
  return Array.isArray(values) && values.length === length && values.every(Number.isFinite)
}

// The original Chronos file is a bare array. The two later exports also
// carry the checkpoint revision, so swapped or stale files fail closed.
export function pair(
  traces: Trace[],
  chronos: Prediction[],
  timesfm: ModelForecasts,
  moirai: ModelForecasts,
): Data {
  const data: Data = { bias: [], resistance: [], mismatch: [], nominal: [] }
  for (const [model, file] of [
    ['timesfm', timesfm],
    ['moirai', moirai],
  ] as const) {
    if (file.model !== model || file.revision !== metadata[model].revision) throw Error('Wrong checkpoint')
  }
  const forecasts = [chronos, timesfm.runs, moirai.runs]
  if (![traces, ...forecasts].every((file) => Array.isArray(file) && file.length === 400))
    throw Error('Incomplete experiment')
  traces.forEach((trace, index) => {
    const { id, seed, past, sensor, process, twin } = trace
    if (
      id !== scenarios[Math.floor(index / 100)] ||
      seed !== (index % 100) + 1 ||
      !series(past, 21) ||
      ![sensor, process, twin].every((values) => series(values, 60)) ||
      !forecasts.every((rows) => {
        const pred = rows[index]
        return pred.id === id && pred.seed === seed && series(pred.p50, 60)
      })
    )
      throw Error('Invalid P-101 run ' + index)
    data[id].push({
      ...trace,
      last: Array(60).fill(past[20]),
      chronos: chronos[index].p50,
      timesfm: timesfm.runs[index].p50,
      moirai: moirai.runs[index].p50,
    })
  })
  return data
}

export function mae(prediction: number[], observed: number[], horizon: Horizon) {
  let sum = 0
  for (let i = 0; i < horizon; i++) sum += Math.abs(prediction[i] - observed[i])
  return sum / horizon
}

// Keep the source script's stable order for ties. Round only for display.
export function best(scores: Scores, scope: Scope) {
  return included[scope].reduce((a, b) => (scores[b] < scores[a] ? b : a))
}

function score(run: Run, target: Target, horizon: Horizon) {
  const values = run[target]
  return {
    last: mae(run.last, values, horizon),
    chronos: mae(run.chronos, values, horizon),
    timesfm: mae(run.timesfm, values, horizon),
    moirai: mae(run.moirai, values, horizon),
    twin: mae(run.twin, values, horizon),
  }
}

const zero = () => ({ last: 0, chronos: 0, timesfm: 0, moirai: 0, twin: 0 })
export function compare(runs: Run[], horizon: Horizon, scope: Scope) {
  const mean = { sensor: zero(), process: zero() }
  const wins = { sensor: zero(), process: zero() }
  const changes: number[] = []
  const scores = runs.map((run) => {
    const result = { sensor: score(run, 'sensor', horizon), process: score(run, 'process', horizon) }
    for (const target of targets) {
      for (const method of methods) mean[target][method] += result[target][method] / runs.length
      wins[target][best(result[target], scope)]++
    }
    if (best(result.sensor, scope) !== best(result.process, scope)) changes.push(run.seed)
    return result
  })
  return { scores, mean, wins, changes }
}

// A separate teaching exercise. Never change the model input or include
// the trailing mean in the comparisons.
export function windowExercise(run: Run, count: number, target: Target, horizon: Horizon) {
  const history = run.past.slice(-count)
  const value = history.reduce((a, b) => a + b, 0) / history.length
  return { value, error: mae(Array(horizon).fill(value), run[target], horizon) }
}

export function readSettings(query: URLSearchParams) {
  const seed = Number(query.get('seed'))
  return {
    lang: query.get('lang') === 'tr' ? ('tr' as const) : ('en' as const),
    scope: scopes.find((key) => key === query.get('scope')) ?? 'all',
    scenario: scenarios.find((id) => id === query.get('scenario')) ?? 'bias',
    target: targets.find((t) => t === query.get('target')) ?? 'sensor',
    seed: Number.isInteger(seed) && seed >= 1 && seed <= 100 ? seed : 1,
    horizon: horizons.find((n) => n === Number(query.get('horizon'))) ?? 60,
  }
}
export type Settings = ReturnType<typeof readSettings>
