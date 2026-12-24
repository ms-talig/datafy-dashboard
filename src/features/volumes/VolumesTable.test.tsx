// FR-6, FR-11, FR-13, FR-14, FR-53 to FR-57, NFR-11.
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listOf } from '../test-support/fakeClient.ts';
import { makeVolume, volumeId } from '../test-support/fixtures.ts';
import { mockLayout } from '../test-support/layout.ts';
import { VolumesTable } from './VolumesTable.tsx';

const volumes = [
  makeVolume(0, { currentSizeGiB: 1000, utilizationPct: 12 }),
  makeVolume(4, { name: null, instanceId: null, utilizationPct: null }),
  makeVolume(10, { eligibility: 'Unsupported' }),
];

function renderTable(onOpenVolume = vi.fn()) {
  render(
    <VolumesTable list={listOf(volumes)} onOpenVolume={onOpenVolume} emptyMessage="none" scrollContainerRef={createRef()} />,
  );
  return onOpenVolume;
}

const cells = (index: number) => {
  const row = screen.getByRole('button', { name: volumeId(index) }).closest('tr');
  if (!row) throw new Error('row not found');
  return within(row).getAllByRole('cell');
};

describe('VolumesTable', () => {
  beforeEach(mockLayout);

  it('has the seven columns (FR-6)', () => {
    renderTable();
    expect(screen.getAllByRole('columnheader').map((header) => header.textContent)).toEqual([
      'Volume',
      'Instance ID',
      'Current Size',
      'Utilization',
      'Eligibility',
      'AutoScale',
      'Review status',
    ]);
  });

  it('formats values with units and separators (FR-55, FR-56)', () => {
    renderTable();
    expect(cells(0).map((cell) => cell.textContent)).toEqual([
      `${volumeId(0)}data-0`,
      'i-0000',
      '1,000 GiB',
      '12%',
      'Supported',
      'No AutoScaler',
      'Needs review',
    ]);
  });

  it('shows N/A and the No Name tag text for missing values (FR-53)', () => {
    renderTable();
    const [volume, instance, , utilization] = cells(4);
    expect(volume).toHaveTextContent('No Name tag');
    expect(instance).toHaveTextContent('N/A');
    expect(utilization).toHaveTextContent('N/A');
  });

  it('labels eligibility in text and keeps review status separate (FR-57, NFR-11)', () => {
    renderTable();
    expect(cells(10)[4]).toHaveTextContent('Unsupported');
    expect(cells(10)[6]).toHaveTextContent('Reviewed');
  });

  it.each([
    [12, 12, '1 - 12 out of 12 volumes'],
    [50, 1200, '1 - 50 out of 1200 volumes'],
    [0, 0, '0 - 0 out of 0 volumes'],
  ])('reports %i loaded of %i matching volumes (FR-10)', (loaded, total, text) => {
    const rows = Array.from({ length: loaded }, (_, index) => makeVolume(index));
    const list = listOf(rows, { totalMatching: total });
    render(<VolumesTable list={list} onOpenVolume={vi.fn()} emptyMessage="none" scrollContainerRef={createRef()} />);
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('states that reviews change nothing else (FR-15, NFR-6)', () => {
    renderTable();
    expect(
      screen.getByText(
        'Saving a review keeps eligibility and AutoScale status unchanged and changes nothing in AWS.',
      ),
    ).toBeInTheDocument();
  });

  it('opens a volume by pointer and by keyboard (FR-11)', async () => {
    const user = userEvent.setup();
    const onOpenVolume = renderTable();
    await user.click(screen.getByRole('button', { name: volumeId(0) }));
    screen.getByRole('button', { name: volumeId(4) }).focus();
    await user.keyboard('{Enter}');
    await user.keyboard(' ');
    expect(onOpenVolume.mock.calls).toEqual([[volumeId(0)], [volumeId(4)], [volumeId(4)]]);
  });
});
