import { advance } from './physics';
import { evaluate } from './constraints';
import type {
  CandidateAction,
  ExperimentContext,
  NumericState,
  Recommendation,
  Reason,
} from './types';
export function runExperiment(input: ExperimentContext, id: string): Recommendation {
  const context = structuredClone(input);
  const actions: CandidateAction[] = ['lower', 'hold', 'higher'].map((id, i) => ({
    id: id as CandidateAction['id'],
    speed: Math.round((context.twin.speed + (i - 1) * 0.1) * 100) / 100,
    asset: 'P-101',
  }));
  const branches = actions.map((action) => {
    const points: NumericState[] = [];
    let current: NumericState = { ...context.twin };
    let error: Reason | undefined;
    try {
      for (let i = 0; i < context.horizon; i++) {
        current = advance(current, context.twin.model.parameters, action.speed, 1);
        points.push(current);
      }
    } catch (e) {
      error = e instanceof Error && e.message === 'range' ? 'range' : 'invalid';
      points.length = 0;
    }
    return {
      action,
      initial: structuredClone(context.twin),
      model: structuredClone(context.twin.model),
      points,
      result: evaluate(points, action, context, error),
    };
  });
  // Explicit policy: hard constraints first; then lowest energy, then smallest intervention.
  const feasible = branches
    .filter((b) => b.result.feasible)
    .sort(
      (a, b) =>
        a.result.energy! - b.result.energy! ||
        Math.abs(a.result.change) - Math.abs(b.result.change),
    );
  return {
    id,
    context,
    branches,
    preferred: feasible[0]?.action.id ?? null,
    assumptions: [
      'fixed-model-parameters',
      'no-future-disturbance-information',
      'constant-speed',
      // The exported record carries the tolerance this experiment actually
      // ran, so a reader can check the recommendation against the same number
      // the constraint gate used.
      `end-flow-tolerance-${context.tolerance}`,
      'pressure-every-step',
      'energy-first-among-feasible',
    ],
  };
}
