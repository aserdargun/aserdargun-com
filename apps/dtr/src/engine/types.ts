export type Localized = { tr: string; en: string };
export type ScenarioId = 'nominal' | 'resistance' | 'bias' | 'data' | 'mismatch' | 'conflict';
export interface Parameters {
  shutoff: number;
  pumpCurve: number;
  resistance: number;
  staticHead: number;
  efficiency: number;
  tau: number;
}
export interface NumericState {
  t: number;
  flow: number;
  head: number;
  pressure: number;
  power: number;
  energy: number;
  speed: number;
}
export interface PlantState extends NumericState {
  parameters: Parameters;
}
export interface SensorObservation {
  observedAt: number;
  receivedAt: number;
  flow: number | null;
  pressure: number | null;
  quality: 'fresh' | 'delayed' | 'missing';
  age: number;
}
export interface ModelVersion {
  id: string;
  parameters: Parameters;
  createdAt: number;
  provenance: 'initial' | 'user-hypothesis';
}
export interface TwinState extends NumericState {
  model: ModelVersion;
  initializedFrom: number;
}
export interface Scenario {
  id: ScenarioId;
  title: Localized;
  short: Localized;
  description: Localized;
  mechanism: Localized;
  expected: Localized;
  initialSpeed: number;
  target: number;
  pressureLimit: number;
  changeAt: number | null;
}
export interface Hypothesis {
  id: string;
  title: Localized;
  description: Localized;
}
export interface CandidateAction {
  id: 'hold' | 'lower' | 'higher';
  speed: number;
  asset: 'P-101';
}
export type Reason = 'range' | 'invalid' | 'stale' | 'pressure' | 'target';
export interface ConstraintResult {
  feasible: boolean;
  reasons: Reason[];
  targetError: number | null;
  maxPressure: number | null;
  energy: number | null;
  change: number;
}
export interface ExperimentBranch {
  action: CandidateAction;
  initial: NumericState;
  model: ModelVersion;
  points: NumericState[];
  result: ConstraintResult;
}
export interface ExperimentContext {
  runId: string;
  revision: number;
  time: number;
  twin: TwinState;
  observation: SensorObservation;
  target: number;
  pressureLimit: number;
  tolerance: number;
  horizon: number;
  hypothesis: string;
}
export interface Recommendation {
  id: string;
  context: ExperimentContext;
  branches: ExperimentBranch[];
  preferred: string | null;
  assumptions: string[];
}
export interface Approval {
  runId: string;
  recommendationId: string;
  revision: number;
  modelId: string;
  asset: 'P-101';
  actionId: string;
  speed: number;
  at: number;
  disposition: 'approved' | 'rejected';
  status: 'pending' | 'applied' | 'invalidated' | 'rejected';
}
export interface Outcome {
  recommendationId: string;
  actionId: string;
  start: number;
  end: number;
  actual: NumericState[];
  predicted: NumericState[];
  completed: boolean;
  interrupted: boolean;
}
export interface RunEvent {
  id: number;
  t: number;
  type:
    | 'start'
    | 'step'
    | 'settings'
    | 'model'
    | 'experiment'
    | 'approve'
    | 'reject'
    | 'apply'
    | 'outcome'
    | 'invalidate';
  data: Record<string, unknown>;
}
export interface Frame {
  t: number;
  plant: PlantState;
  observation: SensorObservation;
  twin: TwinState;
}
export interface Run {
  id: string;
  scenario: Scenario;
  seed: number;
  dt: number;
  revision: number;
  plant: PlantState;
  twin: TwinState;
  observation: SensorObservation;
  sensorHistory: SensorObservation[];
  frames: Frame[];
  target: number;
  pressureLimit: number;
  tolerance: number;
  hypothesis: string;
  models: ModelVersion[];
  experiments: Recommendation[];
  approvals: Approval[];
  outcomes: Outcome[];
  events: RunEvent[];
  activeRecommendation: Recommendation | null;
  approval: Approval | null;
}
export interface ExperimentReport {
  schemaVersion: 'dtr.experiment/1.0';
  appVersion: '1.0.0';
  synthetic: true;
  run: Run;
  units: Record<string, string>;
  limitations: string[];
}
