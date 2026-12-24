// FR-22, FR-23, FR-46, FR-53 to FR-57.
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VolumeInfo } from '../../../shared/domain/types.ts';
import { failed, loading, ready, resetFake, setState } from '../test-support/fakeClient.ts';
import { makeVolume, volumeId } from '../test-support/fixtures.ts';
import { VolumeDetailsDrawer } from './VolumeDetailsDrawer.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const id = volumeId(0);
const open = () =>
  render(<VolumeDetailsDrawer volumeId={id} onClose={vi.fn()} getReturnFocusTarget={() => null} />);
const withDetails = (overrides: Partial<VolumeInfo> = {}) =>
  setState({ volumes: { [id]: ready(makeVolume(0, overrides)) } });
const rows = () =>
  screen.getAllByRole('term').map((term) => [term.textContent, term.nextElementSibling?.textContent]);

describe('volume details', () => {
  beforeEach(resetFake);

  it('shows the FR-22 fields in order with their formats', () => {
    withDetails();
    open();
    expect(rows().slice(0, 17)).toEqual([
      ['Volume ID', id],
      ['Name tag', 'data-0'],
      ['Instance ID', 'i-0000'],
      ['Region', 'eu-west-1'],
      ['Volume Type', 'gp3'],
      ['State', 'in-use'],
      ['Last attached (UTC)', '11 Feb 2026'],
      ['Utilization', '36%'],
      ['Used', '1,024 GiB'],
      ['Current Size', '2,048 GiB'],
      ['Original Size', '4,096 GiB'],
      ['IOPS', '3,000'],
      ['Throughput', '125'],
      ['Cluster', 'prod'],
      ['Node Group', 'workers'],
      ['Eligibility', 'Supported'],
      ['AutoScale status', 'No AutoScaler'],
    ]);
  });

  it('shows missing values as N/A and No Name tag (FR-53)', () => {
    withDetails({
      name: null,
      instanceId: null,
      lastAttached: null,
      usedGiB: null,
      utilizationPct: null,
      cluster: null,
      nodeGroup: null,
    });
    open();
    const values = Object.fromEntries(rows());
    expect(values['Name tag']).toBe('No Name tag');
    for (const label of ['Instance ID', 'Last attached (UTC)', 'Used', 'Utilization', 'Cluster', 'Node Group']) {
      expect(values[label]).toBe('N/A');
    }
    expect(screen.getByRole('dialog')).toHaveAccessibleName(`Volume details: ${id}`);
  });

  it('shows eligibility notes and tags with their count (FR-23)', () => {
    withDetails();
    open();
    const notes = screen.getByRole('region', { name: 'Eligibility notes' });
    expect(notes).toHaveTextContent('Within limits');
    const tags = screen.getByRole('region', { name: 'Volume tags 2' });
    expect(within(tags).getAllByRole('term').map((term) => term.textContent)).toEqual(['team', 'env']);
  });

  it('shows notes that share a title without a React key error', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    withDetails({
      eligibilityNotes: [
        { title: 'Limit', detail: 'First limit' },
        { title: 'Limit', detail: 'Second limit' },
      ],
    });
    open();
    const notes = screen.getByRole('region', { name: 'Eligibility notes' });
    expect(within(notes).getAllByRole('definition').map((node) => node.textContent)).toEqual([
      'First limit',
      'Second limit',
    ]);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('shows N/A for empty notes and tags', () => {
    withDetails({ eligibilityNotes: [], tags: [] });
    open();
    expect(screen.getByRole('region', { name: 'Eligibility notes' })).toHaveTextContent('N/A');
    expect(screen.getByRole('region', { name: 'Volume tags 0' })).toHaveTextContent('N/A');
  });

  it('has its own loading and error states with Retry (FR-46)', async () => {
    const retry = vi.fn();
    setState({ volumes: { [id]: loading() } });
    open();
    expect(screen.getByText('Loading volume details')).toBeInTheDocument();

    act(() => setState({ volumes: { [id]: failed(retry) } }));
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.queryByText('Loading volume details')).not.toBeInTheDocument();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
