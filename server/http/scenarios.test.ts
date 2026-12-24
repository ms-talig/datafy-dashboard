// FR-46-48, FR-52
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENARIO_DELAY_MS } from '../../shared/api/contracts.ts';
import { applyScenario } from './scenarios.ts';

describe('applyScenario', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('fails only the targeted request', async () => {
    await expect(applyScenario('error-details', 'details')).rejects.toMatchObject({
      code: 'SERVER_ERROR',
    });
    await expect(applyScenario('error-details', 'review')).resolves.toBeUndefined();
  });

  it('delays the targeted request by the fixed duration', async () => {
    const done = vi.fn();
    const pending = applyScenario('delay-review', 'review').then(done);

    await vi.advanceTimersByTimeAsync(SCENARIO_DELAY_MS - 1);
    expect(done).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    await pending;
    expect(done).toHaveBeenCalledOnce();
  });

  it.each(['normal', 'empty', 'delay-details'] as const)(
    'does not wait for an untargeted request under %s',
    async (scenario) => {
      await applyScenario(scenario, 'review');

      expect(vi.getTimerCount()).toBe(0);
    },
  );
});
