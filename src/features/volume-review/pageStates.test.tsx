// FR-46 to FR-48, NFR-12 (same structure across states).
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  calls,
  failed,
  listOf,
  ready,
  resetFake,
  setState,
} from '../test-support/fakeClient.ts';
import { emptyStatistics, makeFleetHistory } from '../test-support/fixtures.ts';
import { mockLayout } from '../test-support/layout.ts';
import { VolumeReviewPage } from './VolumeReviewPage.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const statValues = () => screen.getAllByTestId('stat-value').map((value) => value.textContent);
const filterSelect = () => screen.getByRole('combobox', { name: 'Volume view' });

describe('page states', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('shows skeletons and unknown values while loading (FR-46)', () => {
    // The list and statistics have arrived; the page as a whole has not.
    setState({ page: 'loading' });
    render(<VolumeReviewPage />);
    expect(statValues()).toEqual(['unknown', 'unknown']);
    expect(screen.getByText('Loading fleet utilization')).toBeInTheDocument();
    expect(screen.getByText('Loading volumes')).toBeInTheDocument();
    expect(screen.queryByRole('figure')).not.toBeInTheDocument();
    expect(filterSelect()).toBeDisabled();
    expect(screen.getAllByRole('columnheader')).toHaveLength(7);
    expect(screen.queryByText(/out of/)).not.toBeInTheDocument();

    act(() => setState({ page: 'ready' }));
    expect(filterSelect()).toBeEnabled();
    expect(statValues()).toEqual(['12', '10']);
    expect(screen.getByText('1 - 12 out of 12 volumes')).toBeInTheDocument();
  });

  it('shows one error with one Retry, unknown values and no fleet charts (FR-48)', async () => {
    // Statistics that did load must not be shown beside the page error.
    setState({ page: 'error', lists: { all: failed() } });
    render(<VolumeReviewPage />);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(statValues()).toEqual(['unknown', 'unknown']);
    expect(screen.queryByText('Utilization over time')).not.toBeInTheDocument();
    // The table keeps its frame and column headers around the error (NFR-12).
    const table = screen.getByRole('region', { name: 'Volumes table' });
    expect(within(table).getByRole('alert')).toHaveTextContent('Unable to load volumes');
    expect(within(table).getAllByRole('columnheader')).toHaveLength(7);
    expect(screen.queryByText(/out of/)).not.toBeInTheDocument();
    expect(filterSelect()).toBeDisabled();
    expect(screen.getAllByRole('button', { name: 'Retry' })).toHaveLength(1);
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(calls.pageRetry).toHaveBeenCalledTimes(1);
  });

  it('shows zeros, an empty table and No Results for an empty dataset (FR-47)', () => {
    setState({
      page: 'empty',
      statistics: ready(emptyStatistics),
      lists: { all: listOf([]) },
      fleet: { '3h': ready(makeFleetHistory(0)), '24h': ready(makeFleetHistory(0)) },
    });
    render(<VolumeReviewPage />);
    expect(statValues()).toEqual(['0', '0']);
    expect(screen.getByText('No volumes are available in this account.')).toBeInTheDocument();
    expect(screen.getAllByRole('figure').map((figure) => figure.textContent)).toEqual([
      'No Results',
      'No Results',
    ]);
  });

  it('leaves fleet values alone for an empty filter result (FR-47)', () => {
    render(<VolumeReviewPage />);
    act(() => setState({ filter: 'Unsupported', lists: { Unsupported: listOf([]) } }));
    expect(screen.getByText('No volumes match this view.')).toBeInTheDocument();
    expect(statValues()).toEqual(['12', '10']);
    expect(screen.getByRole('figure', { name: 'Utilization' })).toHaveTextContent('7 points');
  });

  it('gives a list that fails after the page is ready its own Retry (FR-46)', async () => {
    const retry = vi.fn();
    setState({ lists: { all: failed(retry) } });
    render(<VolumeReviewPage />);
    const table = screen.getByRole('region', { name: 'Volumes table' });
    await userEvent.click(within(table).getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(statValues()).toEqual(['12', '10']);
  });
});
