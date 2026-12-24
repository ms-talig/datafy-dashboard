// FR-16, FR-18 to FR-20.
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VolumeListView } from '../../contracts/client.ts';
import { calls, listOf, resetFake } from '../test-support/fakeClient.ts';
import { makeVolumes, volumeId } from '../test-support/fixtures.ts';
import { mockLayout, ROW_HEIGHT, scrollTableTo } from '../test-support/layout.ts';
import { VolumesTable } from './VolumesTable.tsx';

const ref = createRef<HTMLDivElement>();
const table = (count: number, page: Partial<VolumeListView> = {}) => (
  <VolumesTable
    list={listOf(makeVolumes(count), { totalMatching: 5000, hasMore: true, ...page })}
    onOpenVolume={vi.fn()}
    emptyMessage="none"
    scrollContainerRef={ref}
  />
);
const scrollToRow = (row: number) =>
  act(() => scrollTableTo(screen.getByRole('region', { name: 'Volumes table' }), row * ROW_HEIGHT));

describe('incremental loading', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('requests the next page once, when 50 or fewer rows remain below the viewport (FR-16)', () => {
    render(table(150));
    expect(calls.loadMore).not.toHaveBeenCalled();
    // The last visible row is about 10 rows below the first one.
    scrollToRow(80);
    expect(calls.loadMore).not.toHaveBeenCalled();
    scrollToRow(95);
    expect(calls.loadMore).toHaveBeenCalledTimes(1);
    scrollToRow(100);
    expect(calls.loadMore).toHaveBeenCalledTimes(1);
  });

  it('requests again after the appended page still leaves 50 or fewer rows below', () => {
    const { rerender } = render(table(50));
    expect(calls.loadMore).toHaveBeenCalledTimes(1);
    rerender(table(50, { nextPageState: 'loading' }));
    expect(calls.loadMore).toHaveBeenCalledTimes(1);
    rerender(table(60));
    expect(calls.loadMore).toHaveBeenCalledTimes(2);
  });

  it('makes no request once results are exhausted (FR-16)', () => {
    render(table(12, { hasMore: false, totalMatching: 12 }));
    expect(calls.loadMore).not.toHaveBeenCalled();
  });

  it('keeps the rows and announces loading (FR-19)', () => {
    render(table(50, { nextPageState: 'loading' }));
    expect(screen.getByRole('status')).toHaveTextContent('Loading more volumes');
    expect(screen.getByRole('button', { name: volumeId(0) })).toBeInTheDocument();
    expect(calls.loadMore).not.toHaveBeenCalled();
  });

  it('keeps the rows on failure and retries only on demand (FR-20)', async () => {
    render(table(50, { nextPageState: 'error' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load more volumes.');
    expect(screen.getByRole('button', { name: volumeId(0) })).toBeInTheDocument();
    expect(calls.loadMore).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(calls.retryMore).toHaveBeenCalledTimes(1);
  });
});
