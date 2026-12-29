import type {
  CandidateAction,
  ConstraintResult,
  ExperimentContext,
  NumericState,
  Reason,
} from './types';
import { usable } from './sensors';
export function evaluate(
  points: NumericState[],
  action: CandidateAction,
  context: ExperimentContext,
  error?: Reason,
): ConstraintResult {
  const reasons: Reason[] = error ? [error] : [];
  if (!usable(context.observation)) reasons.push('stale');
  const last = points.at(-1);
  const targetError = last ? last.flow - context.target : null;
  const maxPressure = points.length ? Math.max(...points.map((p) => p.pressure)) : null;
  if (maxPressure !== null && maxPressure > context.pressureLimit) reasons.push('pressure');
  if (targetError !== null && Math.abs(targetError) > context.tolerance) reasons.push('target');
  return {
    feasible: reasons.length === 0,
    targetError,
    maxPressure,
    energy: last ? last.energy - context.twin.energy : null,
    change: (action.speed - context.twin.speed) * 100,
    reasons,
  };
}
