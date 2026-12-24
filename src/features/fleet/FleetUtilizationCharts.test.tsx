// FR-28 to FR-32, FR-46, NFR-10 (chart inputs; text alternative: see src/ui).
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calls, failed, loading, ready, resetFake, setState } from '../test-support/fakeClient.ts';
import { makeFleetHistory } from '../test-support/fixtures.ts';
import { FleetUtilizationCharts } from './FleetUtilizationCharts.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const rangeSelect = () => screen.getByRole('combobox', { name: 'Fleet time range' });
const panel = (name: string) => screen.getByRole('figure', { name });
const fleet = (short = ready(makeFleetHistory(7)), long = ready(makeFleetHistory(49))) =>
  setState({ fleet: { '3h': short, '24h': long } });

describe('FleetUtilizationCharts', () => {
  beforeEach(resetFake);

  it('shows the title, data coverage and both panels for the last 3 hours (FR-28, FR-30)', () => {
    render(<FleetUtilizationCharts />);
    expect(screen.getByRole('heading', { name: 'Utilization over time' })).toBeInTheDocument();
    expect(screen.getByText('9 of 12 volumes with utilization data')).toBeInTheDocument();
    expect(rangeSelect()).toHaveValue('3h');
    expect(panel('Utilization')).toHaveTextContent('7 points % 3h primary 180');
    expect(panel('Usage')).toHaveTextContent('7 points GiB 3h secondary 180');
    expect(within(panel('Utilization')).getByTestId('chart-values')).toHaveTextContent('40,40');
    expect(within(panel('Usage')).getByTestId('chart-values')).toHaveTextContent('900,900');
  });

  it('requests 24 hours with its own loading and error states (FR-30, FR-46)', async () => {
    const retry = vi.fn();
    fleet(ready(makeFleetHistory(7)), loading());
    render(<FleetUtilizationCharts />);
    await userEvent.selectOptions(rangeSelect(), '24h');
    expect(calls.useFleetHistory).toHaveBeenLastCalledWith('24h');
    expect(screen.getByRole('status')).toHaveTextContent('Loading fleet utilization');
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();

    act(() => fleet(ready(makeFleetHistory(7)), failed(retry)));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);

    act(() => fleet());
    expect(panel('Utilization')).toHaveTextContent('49 points % 24h');
  });

  it('shows No Results in both panels when the range has no samples (FR-32)', () => {
    fleet(ready(makeFleetHistory(0)));
    render(<FleetUtilizationCharts />);
    expect(panel('Utilization')).toHaveTextContent('No Results');
    expect(panel('Usage')).toHaveTextContent('No Results');
  });
});
