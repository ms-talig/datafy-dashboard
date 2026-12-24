// FR-3 to FR-5, FR-46, FR-48.
import { act, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { failed, loading, ready, resetFake, setState } from '../test-support/fakeClient.ts';
import { statistics, volumeId } from '../test-support/fixtures.ts';
import { FleetStatistics } from './FleetStatistics.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const value = (title: string) =>
  within(screen.getByRole('region', { name: title })).getByTestId('stat-value').textContent;

describe('FleetStatistics', () => {
  beforeEach(resetFake);

  it('shows total volumes and volumes needing review (FR-3)', () => {
    render(<FleetStatistics />);
    expect(value('Total volumes')).toBe('12');
    expect(value('Needs review')).toBe('10');
  });

  it.each([
    ['loading', loading<typeof statistics>()],
    ['failed', failed<typeof statistics>()],
  ])('shows unknown values while statistics are %s (FR-46, FR-48)', (_name, state) => {
    setState({ statistics: state });
    render(<FleetStatistics />);
    expect(value('Total volumes')).toBe('unknown');
    expect(value('Needs review')).toBe('unknown');
  });

  it('ignores the Volume view filter (FR-4)', () => {
    render(<FleetStatistics />);
    act(() => setState({ filter: 'Unsupported', selectedId: volumeId(0) }));
    expect(value('Total volumes')).toBe('12');
    expect(value('Needs review')).toBe('10');
  });

  it('follows the updated Needs review count after a review (FR-5)', () => {
    render(<FleetStatistics />);
    act(() => setState({ statistics: ready({ ...statistics, needsReview: 9 }) }));
    expect(value('Needs review')).toBe('9');
    expect(value('Total volumes')).toBe('12');
  });
});
