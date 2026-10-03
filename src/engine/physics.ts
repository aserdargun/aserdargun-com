import type { NumericState, Parameters } from './types';
import { headToBar, hydraulicPowerKW, energyKWh } from './units';
export const DEFAULT_PARAMETERS: Parameters = {
  shutoff: 50,
  pumpCurve: 0.008,
  resistance: 0.012,
  staticHead: 8,
  efficiency: 0.72,
  tau: 5,
};
export const SPEED_RANGE = [0.6, 1.05] as const;
export const SHUTOFF_RANGE = [35, 60] as const;
export const FLOW_MAX = 65;
export const HEAD_MAX = 70;
export function assertParameters(p: Parameters, speed: number) {
  if (!Object.values(p).every(Number.isFinite) || !Number.isFinite(speed))
    throw new Error('invalid');
  if (speed < SPEED_RANGE[0] || speed > SPEED_RANGE[1]) throw new Error('range');
  if (
    p.shutoff < SHUTOFF_RANGE[0] ||
    p.shutoff > SHUTOFF_RANGE[1] ||
    p.pumpCurve <= 0 ||
    p.resistance <= 0 ||
    p.staticHead < 0 ||
    p.efficiency <= 0 ||
    p.efficiency > 1 ||
    p.tau <= 0
  )
    throw new Error('invalid');
}
export function equilibrium(p: Parameters, speed: number) {
  assertParameters(p, speed);
  // A check valve imposes zero forward flow below static lift; this is a physical boundary.
  return Math.sqrt(
    Math.max(0, (p.shutoff * speed ** 2 - p.staticHead) / (p.pumpCurve + p.resistance)),
  );
}
export function numericState(
  t: number,
  flow: number,
  speed: number,
  energy: number,
  p: Parameters,
): NumericState {
  assertParameters(p, speed);
  const head = p.shutoff * speed ** 2 - p.pumpCurve * flow ** 2;
  if (
    !Number.isFinite(flow) ||
    flow < 0 ||
    flow > FLOW_MAX ||
    !Number.isFinite(head) ||
    head < 0 ||
    head > HEAD_MAX
  )
    throw new Error('invalid');
  return {
    t,
    flow,
    head,
    pressure: headToBar(head),
    power: hydraulicPowerKW(flow, head, p.efficiency),
    energy,
    speed,
  };
}
export function advance(
  state: NumericState,
  p: Parameters,
  speed: number,
  dt: number,
): NumericState {
  if (!Number.isFinite(dt) || dt <= 0) throw new Error('invalid');
  const q = equilibrium(p, speed) + (state.flow - equilibrium(p, speed)) * Math.exp(-dt / p.tau);
  const next = numericState(state.t + dt, q, speed, state.energy, p);
  // Fixed-step right-rectangle energy integration; no dependence on wall clock.
  next.energy += energyKWh(next.power, dt);
  return next;
}
