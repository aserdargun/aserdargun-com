import { afterEach, describe, expect, it } from 'vitest'
import {
  COST_WEIGHTS,
  FIXED_DT,
  LabEngine,
  MEMORY_WEIGHT,
  MODELS,
  SCENARIOS,
  encode,
  predictionError,
  type BeliefObject,
  type BeliefState,
  type Observation,
  type Prediction,
  type TrajectorySample,
  type WorldObject,
} from '../src/core'
import { term, plannerCostLine } from '../src/education/terms'

/**
 * The glossary states formulas a reader can check against the laboratory.
 *
 * The planner cost, the memory weight, the error metric and the forecast
 * horizon are each published as a formula with its own constants. Those
 * formulas used to be prose written next to the code rather than over it, so
 * nothing compared them: retuning a weight or changing a decay would leave
 * the glossary stating a formula the laboratory no longer uses, with the
 * suite still green.
 *
 * The constants behind the formulas are named in the core now, and these
 * checks read the published sentence and compare it with the code.
 */

const engines: LabEngine[] = []
async function create(
  scenario: Parameters<typeof LabEngine.create>[0] = 'dynamics',
) {
  const engine = await LabEngine.create(scenario)
  engines.push(engine)
  return engine
}
afterEach(() => {
  for (const engine of engines.splice(0)) engine.dispose()
})

/** Every number a piece of published copy states. */
const numbers = (text: string, locale: 'en' | 'tr'): number[] =>
  (text.match(/\d+(?:[.,]\d+)*/g) ?? []).map((raw) =>
    Number(
      locale === 'tr'
        ? raw.replace(/\./g, '').replace(',', '.')
        : raw.replace(/,/g, ''),
    ),
  )

const worldObject = (): WorldObject => ({
  id: 'cube',
  label: 'Cube',
  kind: 'cube',
  position: [1, 0, 1],
  size: [0.2, 0.2, 0.2],
  velocity: [0, 0, 0],
  angularVelocity: [0, 0, 0],
  rotation: [0, 0, 0, 1],
  color: '#cccccc',
  dynamic: true,
})

const beliefObject = (confidence: number): BeliefObject => ({
  ...worldObject(),
  visible: false,
  confidence,
  lastSeenTick: 0,
})

const observationAt = (time: number, objects: WorldObject[] = []): Observation => ({
  tick: Math.round(time / FIXED_DT),
  time,
  objects,
  visibleIds: objects.map((object) => object.id),
  camera: {
    position: [0, 0, 0],
    direction: [1, 0, 0],
    fov: 60,
    range: 20,
  },
})

const memoryAt = (time: number, objects: BeliefObject[]): BeliefState => ({
  tick: Math.round(time / FIXED_DT),
  time,
  objects,
  innovation: 0,
})

const sample = (tick: number, position: [number, number, number]): TrajectorySample => ({
  tick,
  time: tick * FIXED_DT,
  position,
  velocity: [0, 0, 0],
})

describe('the published planner cost is the cost that is computed', () => {
  it('states the three weights the score is built from', () => {
    for (const locale of ['en', 'tr'] as const) {
      const stated = numbers(term('planner', locale).example, locale)
      // "Cost = 10 x goal distance + 30 if collision + 0.08 x path length."
      expect(stated, `planner cost (${locale})`).toHaveLength(3)
      expect(stated[0], `goal distance weight (${locale})`).toBe(COST_WEIGHTS.goalDistance)
      expect(stated[1], `collision penalty (${locale})`).toBe(COST_WEIGHTS.collision)
      expect(stated[2], `path length weight (${locale})`).toBe(COST_WEIGHTS.pathLength)
    }
  })

  it('scores a straight forecast with exactly those weights', async () => {
    const engine = await create()
    engine.step(60)
    const belief = structuredClone(engine.belief)
    const world = structuredClone(engine.state)
    const parameters = structuredClone(engine.parameters)
    const forecast = MODELS.constant.predict(belief, 'wait', 2, {
      scenario: 'dynamics',
      focusObjectId: SCENARIOS.dynamics.focusObjectId,
      goal: world.goal,
      parameters,
    })
    // The constant model travels in a straight line, so the path it scores is
    // the distance between its first and last sample.
    const first = forecast.samples[0].position
    const last = forecast.samples.at(-1)!.position
    const travelled = Math.hypot(
      last[0] - first[0],
      last[1] - first[1],
      last[2] - first[2],
    )
    expect(forecast.score).toBeCloseTo(
      forecast.goalDistance * COST_WEIGHTS.goalDistance +
        travelled * COST_WEIGHTS.pathLength,
      6,
    )
  })

  it('states the same weights in the score panel the reader compares', () => {
    // The score panel publishes the planner cost next to the candidate scores.
    // That sentence used to be a literal in the inspector component, so the
    // glossary copy was compared with the code and this one was not.
    for (const locale of ['en', 'tr'] as const) {
      const stated = numbers(plannerCostLine(locale), locale)
      // "Cost = 10 × goal distance + 30 if collision + 0.08 × path length."
      expect(stated, `planner cost (${locale})`).toHaveLength(3)
      expect(stated[0], `goal distance weight (${locale})`).toBe(
        COST_WEIGHTS.goalDistance,
      )
      expect(stated[1], `collision penalty (${locale})`).toBe(
        COST_WEIGHTS.collision,
      )
      expect(stated[2], `path length weight (${locale})`).toBe(
        COST_WEIGHTS.pathLength,
      )
    }
  })
})

describe('the published memory weight is the weight that is applied', () => {
  it('states the decay and the floor', () => {
    for (const locale of ['en', 'tr'] as const) {
      const stated = numbers(term('memory', locale).example, locale)
      // "The weight multiplies by exp(-0.22 x hidden seconds), down to 0.05.
      // Seeing the object again restores it to 1."
      expect(stated, `memory weight (${locale})`).toContain(MEMORY_WEIGHT.decayPerSecond)
      expect(stated, `memory weight (${locale})`).toContain(MEMORY_WEIGHT.floor)
    }
  })

  it('decays a hidden object by the stated factor and floors it there', () => {
    const decayed = encode(observationAt(1), memoryAt(0, [beliefObject(1)]))
    expect(decayed.objects[0].confidence).toBeCloseTo(
      Math.exp(-MEMORY_WEIGHT.decayPerSecond),
      6,
    )
    const floored = encode(observationAt(1000), memoryAt(0, [beliefObject(1)]))
    expect(floored.objects[0].confidence).toBeCloseTo(MEMORY_WEIGHT.floor, 6)
  })

  it('restores the weight to one when the object is seen again', () => {
    const memory = memoryAt(0, [beliefObject(0.2)])
    const seen = encode(observationAt(1, [worldObject()]), memory)
    expect(seen.objects[0].visible).toBe(true)
    expect(seen.objects[0].confidence).toBe(1)
  })
})

describe('the published metric is the metric that is measured', () => {
  it('states the worked RMSE example the error metric produces', () => {
    const quoted = term('rmse', 'en').example.match(/≈\s*([\d.]+)/)
    expect(quoted, 'no RMSE value in the published example').not.toBeNull()
    // "For errors of 0 m and 2 m, RMSE = sqrt((0^2 + 2^2) / 2) ≈ 1.414 m."
    const prediction = {
      samples: [sample(0, [0, 0, 0]), sample(1, [0, 0, 0])],
    } as Prediction
    const actual = [sample(0, [0, 0, 0]), sample(1, [2, 0, 0])]
    const error = predictionError(prediction, actual, {
      goalDistance: 1,
      success: false,
    })
    expect(error.trajectoryError).toBeCloseTo(Number(quoted![1]), 3)
    expect(error.trajectoryError).toBeCloseTo(Math.sqrt((0 ** 2 + 2 ** 2) / 2), 6)
  })

  it('states the forecast horizon the prediction actually spans', async () => {
    const english = numbers(term('horizon', 'en').example, 'en')
    const turkish = numbers(term('horizon', 'tr').example, 'tr')
    // "A 10 s forecast made at t = 2 s ends at t = 12 s."
    expect(english, 'horizon example (en)').toHaveLength(3)
    expect(turkish, 'horizon example (tr)').toHaveLength(3)
    // Both languages state the same three numbers.
    expect([...turkish].sort((a, b) => a - b)).toEqual(
      [...english].sort((a, b) => a - b),
    )
    // The forecast ends when the horizon is spent, whichever way the sentence
    // orders the three figures.
    const sorted = [...english].sort((a, b) => a - b)
    expect(sorted[2]).toBeCloseTo(sorted[0] + sorted[1], 6)

    const engine = await create()
    engine.step(120)
    const belief = structuredClone(engine.belief)
    const world = structuredClone(engine.state)
    const parameters = structuredClone(engine.parameters)
    expect(belief.time).toBeCloseTo(2, 6)
    const forecast = MODELS.constant.predict(belief, 'wait', english[0], {
      scenario: 'dynamics',
      focusObjectId: SCENARIOS.dynamics.focusObjectId,
      goal: world.goal,
      parameters,
    })
    const first = forecast.samples[0]
    const last = forecast.samples.at(-1)!
    expect(last.time).toBeCloseTo(12, 6)
    expect((last.tick - first.tick) * FIXED_DT).toBeCloseTo(10, 6)
  })
})

describe('the published sensitivity design is the design that runs', () => {
  it('states the nine runs the analysis performs', async () => {
    const engine = await create('dynamics')
    engine.step(60)
    engine.predict('biased', 2)
    engine.selectAction('wait')
    const analysis = engine.analyze(0.5)!
    const stated = term('sensitivity', 'en').example.match(/^(\w+)\s+runs/)
    expect(stated, 'no run count in the published example').not.toBeNull()
    expect(analysis.ensemble.members).toHaveLength(9)
    expect(stated![1].toLowerCase()).toBe('nine')
    expect(term('sensitivity', 'tr').example.split(' ')[0]).toBe('Dokuz')
  })
})
