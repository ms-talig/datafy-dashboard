// Demo scenarios, simulated per request (IF-3, D5-8). They never change a store.
import {
  SCENARIO_DELAY_MS,
  type Scenario,
  type ScenarioTarget,
} from '../../shared/api/contracts.ts';
import { DomainError } from '../domain/errors.ts';

/** Fails or delays the request when the scenario targets it; otherwise does nothing. */
export async function applyScenario(scenario: Scenario, target: ScenarioTarget): Promise<void> {
  if (scenario === `error-${target}`) {
    throw new DomainError('SERVER_ERROR', 'Something went wrong on the server. Try again.');
  }
  if (scenario === `delay-${target}`) {
    await new Promise((resolve) => setTimeout(resolve, SCENARIO_DELAY_MS));
  }
}
