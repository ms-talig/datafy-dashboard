// Container tests (C-6). FR-7, FR-8, FR-17, NFR-7, NFR-8.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { calls, loading, resetFake, setState } from '../test-support/fakeClient.ts';
import { volumeId } from '../test-support/fixtures.ts';
import { mockLayout } from '../test-support/layout.ts';
import { VolumeReviewPanel } from './VolumeReviewPanel.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const filterSelect = () => screen.getByRole('combobox', { name: 'Volume view' });
const openButtons = () => within(screen.getByRole('table')).queryAllByRole('button');

describe('VolumeReviewPanel toolbar', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('offers the four views with fleet counts and starts on All Volumes (FR-7)', () => {
    render(<VolumeReviewPanel />);
    expect(filterSelect()).toHaveValue('all');
    expect(within(filterSelect()).getAllByRole('option').map((option) => option.textContent)).toEqual([
      'All Volumes 12',
      'Supported 4',
      'Pending Setup 3',
      'Unsupported 5',
    ]);
    expect(screen.getByRole('button', { name: 'Filters' })).toBeEnabled();
  });

  it('asks the client to filter and shows the list of the new filter (FR-8, FR-17)', async () => {
    render(<VolumeReviewPanel />);
    await userEvent.selectOptions(filterSelect(), 'Pending Setup');
    expect(calls.setFilter).toHaveBeenCalledExactlyOnceWith('Pending Setup');
    expect(calls.useVolumeList).toHaveBeenLastCalledWith('Pending Setup');
    expect(openButtons()).toHaveLength(3);
  });

  it('disables the select without counts while statistics are unavailable', () => {
    setState({ statistics: loading() });
    render(<VolumeReviewPanel />);
    expect(filterSelect()).toBeDisabled();
    expect(filterSelect()).toHaveDisplayValue('All Volumes —');
    expect(screen.getByRole('button', { name: volumeId(0) })).toBeInTheDocument();
  });
});
