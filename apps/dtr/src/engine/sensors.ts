import type { PlantState, ScenarioId, SensorObservation } from './types';
// Documented amplitudes and the staleness limit. The method page reads these
// names, so the text cannot claim a different sensor model than the one run.
export const FLOW_NOISE = 0.18;
export const PRESSURE_NOISE = 0.006;
export const MAX_OBSERVATION_AGE = 2;
// Stateless seeded channel/time noise: exports replay exactly; no Math.random or wall clock.
export function noise(seed: number, t: number, channel: number) {
  let x = (seed ^ Math.imul(t + 1, 374761393) ^ Math.imul(channel + 1, 668265263)) >>> 0;
  x = Math.imul(x ^ (x >>> 13), 1274126177) >>> 0;
  return (((x ^ (x >>> 16)) >>> 0) / 4294967296) * 2 - 1;
}
export function sample(plant: PlantState, scenario: ScenarioId, seed: number): SensorObservation {
  return {
    observedAt: plant.t,
    receivedAt: plant.t,
    flow:
      plant.flow +
      noise(seed, plant.t, 0) * FLOW_NOISE +
      (scenario === 'bias' && plant.t >= 12 ? -6 : 0),
    pressure: plant.pressure + noise(seed, plant.t, 1) * PRESSURE_NOISE,
    quality: 'fresh',
    age: 0,
  };
}
export function deliver(
  history: SensorObservation[],
  t: number,
  scenario: ScenarioId,
): SensorObservation {
  if (scenario === 'data' && t >= 12 && t < 24)
    return { observedAt: t, receivedAt: t, flow: null, pressure: null, quality: 'missing', age: 0 };
  const delay = scenario === 'data' && t >= 24 && t < 36 ? 5 : 0;
  const source = history.findLast((o) => o.observedAt <= t - delay);
  if (!source)
    return { observedAt: t, receivedAt: t, flow: null, pressure: null, quality: 'missing', age: 0 };
  return {
    ...source,
    receivedAt: t,
    age: t - source.observedAt,
    quality: delay ? 'delayed' : 'fresh',
  };
}
export const usable = (o: SensorObservation) =>
  o.quality !== 'missing' && o.flow !== null && o.pressure !== null && o.age <= MAX_OBSERVATION_AGE;
