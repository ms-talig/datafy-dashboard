// FR-33 to FR-36, FR-46, NFR-10 (chart inputs).
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calls, failed, loading, ready, resetFake, setState } from '../test-support/fakeClient.ts';
import { makeSamples, volumeId } from '../test-support/fixtures.ts';
import { VolumeDetailsDrawer } from './VolumeDetailsDrawer.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const drawer = (index: number) => (
  <VolumeDetailsDrawer volumeId={volumeId(index)} onClose={vi.fn()} getReturnFocusTarget={() => null} />
);
const panel = (name: string) => screen.getByRole('figure', { name });
const range = () => screen.getByRole('combobox', { name: 'Volume time range' });

describe('volume utilization charts', () => {
  beforeEach(resetFake);

  it('shows two panels for the last 3 hours by default (FR-33, FR-34)', () => {
    render(drawer(0));
    expect(range()).toHaveValue('3h');
    expect(panel('Utilization')).toHaveTextContent('7 points % 3h primary 160');
    expect(panel('Usage')).toHaveTextContent('7 points GiB 3h secondary 160');
  });

  it('changes its own range without touching the fleet range (FR-34)', async () => {
    render(drawer(0));
    await userEvent.selectOptions(range(), '24h');
    expect(panel('Utilization')).toHaveTextContent('49 points % 24h');
    expect(calls.useFleetHistory).not.toHaveBeenCalled();
  });

  it('never shows the previous volume or range while the next one loads (FR-36)', async () => {
    setState({
      histories: {
        [`${volumeId(0)}:3h`]: ready(makeSamples(7)),
        [`${volumeId(0)}:24h`]: loading(),
        [`${volumeId(1)}:3h`]: loading(),
      },
    });
    const { rerender } = render(drawer(0));
    await userEvent.selectOptions(range(), '24h');
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    expect(screen.getByText('Loading volume utilization')).toBeInTheDocument();

    rerender(drawer(1));
    expect(range()).toHaveValue('3h');
    expect(calls.useVolumeHistory).toHaveBeenLastCalledWith(volumeId(1), '3h');
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
  });

  it('shows No Results in both panels without samples (FR-35)', () => {
    setState({ histories: { [`${volumeId(0)}:3h`]: ready([]) } });
    render(drawer(0));
    expect(panel('Utilization')).toHaveTextContent('No Results');
    expect(panel('Usage')).toHaveTextContent('No Results');
  });

  it('offers Retry after a failure (FR-46)', async () => {
    const retry = vi.fn();
    setState({ histories: { [`${volumeId(0)}:3h`]: failed(retry) } });
    render(drawer(0));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);

    act(() => setState({ histories: { [`${volumeId(0)}:3h`]: ready(makeSamples(7)) } }));
    expect(panel('Usage')).toHaveTextContent('7 points');
  });
});
