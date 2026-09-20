// No plant/scenario imports: only observations, public commands and its own parameters enter the twin.
import { advance, numericState } from './physics';
import type { ModelVersion, SensorObservation, TwinState } from './types';
export function initializeTwin(
  observation: SensorObservation,
  speed: number,
  model: ModelVersion,
): TwinState {
  if (observation.flow === null) throw new Error('missing');
  return {
    ...numericState(observation.observedAt, observation.flow, speed, 0, model.parameters),
    model: structuredClone(model),
    initializedFrom: observation.observedAt,
  };
}
export function stepTwin(twin: TwinState, speed: number, dt: number): TwinState {
  return {
    ...advance(twin, twin.model.parameters, speed, dt),
    model: twin.model,
    initializedFrom: twin.initializedFrom,
  };
}
