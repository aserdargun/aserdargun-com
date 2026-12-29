import { createPlant, stepPlant } from './plant';
import { sample, deliver } from './sensors';
import { initializeTwin, stepTwin } from './twin';
import { DEFAULT_PARAMETERS, SHUTOFF_RANGE, numericState } from './physics';
import { runExperiment } from './experiments';
import { canApply, isCurrent } from './approval';
import type {
  Approval,
  ExperimentContext,
  ExperimentReport,
  ModelVersion,
  Run,
  RunEvent,
  Scenario,
} from './types';
// Numeric run limits. The laboratory panels and the method page read these
// names, so the interface cannot advertise a window the engine does not run.
export const RUN_DT = 1;
export const RUN_LIMIT = 600;
export const FORECAST_HORIZON = 60;
export const FLOW_TOLERANCE = 4;
function event(run: Run, type: RunEvent['type'], data: Record<string, unknown> = {}) {
  run.events.push({ id: run.events.length, t: run.plant.t, type, data: structuredClone(data) });
}
function frame(run: Run) {
  run.frames.push(
    structuredClone({
      t: run.plant.t,
      plant: run.plant,
      observation: run.observation,
      twin: run.twin,
    }),
  );
}
function invalidate(run: Run) {
  if (run.approval?.status === 'pending') {
    run.approval.status = 'invalidated';
    event(run, 'invalidate', { recommendationId: run.approval.recommendationId });
  }
  run.revision++;
}
export function createRun(scenario: Scenario, seed = 2026, id = 'run-1'): Run {
  const plant = createPlant(scenario),
    observation = sample(plant, scenario.id, seed);
  const model: ModelVersion = {
    id: 'v1.0',
    parameters: { ...DEFAULT_PARAMETERS },
    createdAt: 0,
    provenance: 'initial',
  };
  const twin = initializeTwin(observation, plant.speed, model);
  const run: Run = {
    id,
    scenario: structuredClone(scenario),
    seed,
    dt: RUN_DT,
    revision: 0,
    plant,
    twin,
    observation,
    sensorHistory: [observation],
    frames: [],
    target: scenario.target,
    pressureLimit: scenario.pressureLimit,
    tolerance: FLOW_TOLERANCE,
    hypothesis: 'unknown',
    models: [model],
    experiments: [],
    approvals: [],
    outcomes: [],
    events: [],
    activeRecommendation: null,
    approval: null,
  };
  event(run, 'start', { scenario: scenario.id, seed, dt: RUN_DT });
  frame(run);
  return run;
}
export function stepRun(input: Run, steps = 1): Run {
  const run = structuredClone(input);
  for (let i = 0; i < steps; i++) {
    if (run.plant.t >= RUN_LIMIT) break;
    invalidate(run);
    run.plant = stepPlant(run.plant, run.scenario, run.dt);
    run.sensorHistory.push(sample(run.plant, run.scenario.id, run.seed));
    run.observation = deliver(run.sensorHistory, run.plant.t, run.scenario.id);
    run.twin = stepTwin(run.twin, run.plant.speed, run.dt);
    for (const outcome of run.outcomes.filter((o) => !o.completed && !o.interrupted)) {
      outcome.actual.push({ ...run.plant });
      if (run.plant.t === outcome.end) {
        outcome.completed = true;
        event(run, 'outcome', {
          recommendationId: outcome.recommendationId,
          start: outcome.start,
          end: outcome.end,
        });
      }
    }
    event(run, 'step');
    frame(run);
  }
  return run;
}
export function updateSettings(
  input: Run,
  settings: Partial<Pick<Run, 'target' | 'pressureLimit' | 'hypothesis'>>,
): Run {
  const run = structuredClone(input);
  if (
    settings.target !== undefined &&
    (!Number.isFinite(settings.target) || settings.target < 10 || settings.target > 60)
  )
    throw new Error('invalid');
  if (
    settings.pressureLimit !== undefined &&
    (!Number.isFinite(settings.pressureLimit) ||
      settings.pressureLimit < 1 ||
      settings.pressureLimit > 5)
  )
    throw new Error('invalid');
  invalidate(run);
  Object.assign(run, settings);
  event(run, 'settings', settings);
  return run;
}
export function reviseModel(input: Run, shutoff: number): Run {
  if (!Number.isFinite(shutoff) || shutoff < SHUTOFF_RANGE[0] || shutoff > SHUTOFF_RANGE[1])
    throw new Error('invalid');
  const run = structuredClone(input);
  invalidate(run);
  const model: ModelVersion = {
    id: `v1.${run.models.length}`,
    parameters: { ...run.twin.model.parameters, shutoff },
    createdAt: run.plant.t,
    provenance: 'user-hypothesis',
  };
  run.models.push(model);
  run.twin = {
    ...run.twin,
    ...numericState(run.twin.t, run.twin.flow, run.twin.speed, run.twin.energy, model.parameters),
    model,
  };
  event(run, 'model', { model });
  return run;
}
export function experiment(input: Run): Run {
  if (input.plant.t + FORECAST_HORIZON > RUN_LIMIT) throw new Error('horizon');
  const run = structuredClone(input);
  invalidate(run);
  const context: ExperimentContext = {
    runId: run.id,
    revision: run.revision,
    time: run.plant.t,
    twin: run.twin,
    observation: run.observation,
    target: run.target,
    pressureLimit: run.pressureLimit,
    tolerance: run.tolerance,
    horizon: FORECAST_HORIZON,
    hypothesis: run.hypothesis,
  };
  const recommendation = runExperiment(context, `${run.id}:e${run.experiments.length + 1}`);
  run.activeRecommendation = recommendation;
  run.experiments.push(recommendation);
  run.approval = null;
  event(run, 'experiment', { recommendationId: recommendation.id });
  return run;
}
export function decide(input: Run, actionId: string, disposition: Approval['disposition']): Run {
  const run = structuredClone(input),
    r = run.activeRecommendation;
  if (!r || !isCurrent(run, r)) throw new Error('stale');
  const branch = r.branches.find((b) => b.action.id === actionId);
  if (!branch || (disposition === 'approved' && !branch.result.feasible))
    throw new Error('invalid');
  if (run.approval?.status === 'pending') run.approval.status = 'invalidated';
  const approval: Approval = {
    runId: run.id,
    recommendationId: r.id,
    revision: run.revision,
    modelId: run.twin.model.id,
    asset: 'P-101',
    actionId,
    speed: branch.action.speed,
    at: run.plant.t,
    disposition,
    status: disposition === 'approved' ? 'pending' : 'rejected',
  };
  run.approval = approval;
  run.approvals.push(approval);
  event(run, disposition === 'approved' ? 'approve' : 'reject', { approval });
  if (disposition === 'rejected') {
    run.activeRecommendation = null;
    run.revision++;
  }
  return run;
}
export function apply(input: Run): Run {
  const run = structuredClone(input);
  if (!run.approval || !canApply(run, run.approval)) throw new Error('stale');
  const r = run.activeRecommendation!,
    branch = r.branches.find((b) => b.action.id === run.approval!.actionId)!;
  for (const o of run.outcomes.filter((o) => !o.completed)) o.interrupted = true;
  run.outcomes.push({
    recommendationId: r.id,
    actionId: branch.action.id,
    start: run.plant.t,
    end: run.plant.t + r.context.horizon,
    actual: [],
    predicted: structuredClone(branch.points),
    completed: false,
    interrupted: false,
  });
  run.plant.speed = branch.action.speed;
  run.approval.status = 'applied';
  event(run, 'apply', { approval: run.approval });
  invalidate(run);
  return run;
}
export function exportReport(run: Run): ExperimentReport {
  return structuredClone({
    schemaVersion: 'dtr.experiment/1.0',
    appVersion: '1.0.0',
    synthetic: true,
    run,
    units: {
      time: 's',
      flow: 'm3/h',
      head: 'm',
      pressure: 'bar (differential)',
      power: 'kW (shaft)',
      energy: 'kWh (shaft)',
      speed: 'fraction',
    },
    limitations: [
      'Synthetic educational model; no field validation.',
      'No PLC, DCS, network command, LLM or safety-system integration.',
      'Deterministic numerical outcomes, not failure probabilities.',
    ],
  });
}
export function replayFrame(run: Run, index: number) {
  return structuredClone(run.frames[Math.max(0, Math.min(run.frames.length - 1, index))]);
}

export function clearPendingApproval(input: Run): Run {
  const run = structuredClone(input);
  if (run.approval?.status === 'pending') {
    run.approval.status = 'invalidated';
    event(run, 'invalidate', {
      reason: 'selection-changed',
      recommendationId: run.approval.recommendationId,
    });
  }
  return run;
}
