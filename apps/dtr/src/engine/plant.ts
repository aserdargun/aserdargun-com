import { advance, DEFAULT_PARAMETERS, equilibrium, numericState } from './physics';
import type { PlantState, Scenario } from './types';
export function createPlant(scenario: Scenario): PlantState {
  const parameters = { ...DEFAULT_PARAMETERS };
  return {
    ...numericState(
      0,
      equilibrium(parameters, scenario.initialSpeed),
      scenario.initialSpeed,
      0,
      parameters,
    ),
    parameters,
  };
}
export function stepPlant(plant: PlantState, scenario: Scenario, dt: number): PlantState {
  const parameters = { ...plant.parameters };
  if (scenario.changeAt !== null && plant.t + dt >= scenario.changeAt) {
    if (scenario.id === 'resistance') parameters.resistance = 0.025;
    if (scenario.id === 'mismatch') parameters.shutoff = 42;
  }
  return { ...advance(plant, parameters, plant.speed, dt), parameters };
}
