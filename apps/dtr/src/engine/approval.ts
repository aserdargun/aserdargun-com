import type { Approval, Recommendation, Run } from './types';
import { usable } from './sensors';
import { SPEED_RANGE } from './physics';
export function isCurrent(run: Run, recommendation: Recommendation): boolean {
  return (
    recommendation.context.runId === run.id &&
    recommendation.context.revision === run.revision &&
    recommendation.context.twin.model.id === run.twin.model.id &&
    recommendation.context.time === run.plant.t
  );
}
export function canApply(run: Run, approval: Approval): boolean {
  const r = run.activeRecommendation;
  if (
    !r ||
    !isCurrent(run, r) ||
    !usable(run.observation) ||
    approval.disposition !== 'approved' ||
    approval.status !== 'pending'
  )
    return false;
  const branch = r.branches.find((b) => b.action.id === approval.actionId);
  return (
    !!branch?.result.feasible &&
    approval.asset === 'P-101' &&
    approval.runId === run.id &&
    approval.revision === run.revision &&
    approval.recommendationId === r.id &&
    approval.modelId === run.twin.model.id &&
    approval.at === run.plant.t &&
    approval.speed === branch.action.speed &&
    approval.speed >= SPEED_RANGE[0] &&
    approval.speed <= SPEED_RANGE[1] &&
    r.context.target === run.target &&
    r.context.pressureLimit === run.pressureLimit
  );
}
