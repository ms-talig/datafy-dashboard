// FR-12 to FR-14, FR-17, FR-19, NFR-2, NFR-7.
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { listOf, resetFake } from '../test-support/fakeClient.ts';
import { makeVolume, makeVolumes, volumeId } from '../test-support/fixtures.ts';
import { mockLayout, ROW_HEIGHT, scrollTableTo } from '../test-support/layout.ts';
import { rangeExtractor } from './useVirtualRows.ts';
import { VolumeReviewPanel } from './VolumeReviewPanel.tsx';
import { VolumesTable } from './VolumesTable.tsx';

vi.mock('../../client/index.ts', async () => (await import('../test-support/fakeClient.ts')).clientModule);
vi.mock('../../ui/index.ts', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...(await import('../test-support/uiDoubles.tsx')),
}));

const container = () => screen.getByRole('region', { name: 'Volumes table' });
const openButton = (index: number) => screen.queryByRole('button', { name: volumeId(index) });

const ref = createRef<HTMLDivElement>();
const table = (volumes = makeVolumes(5000)) => (
  <VolumesTable list={listOf(volumes)} onOpenVolume={vi.fn()} emptyMessage="none" scrollContainerRef={ref} />
);

describe('rangeExtractor (NFR-7)', () => {
  const range = { startIndex: 20, endIndex: 30, overscan: 10, count: 100 };
  const overscanned = Array.from({ length: 31 }, (_, index) => index + 10);

  it('adds a focused row outside the overscanned range, in order', () => {
    expect(rangeExtractor(range, 2)).toEqual([2, ...overscanned]);
    expect(rangeExtractor(range, 90)).toEqual([...overscanned, 90]);
  });

  it.each([-1, 25, 100])('leaves the range unchanged for index %i', (pinned) => {
    expect(rangeExtractor(range, pinned)).toEqual(overscanned);
  });
});

describe('virtualized rows', () => {
  beforeEach(() => {
    resetFake();
    mockLayout();
  });

  it('mounts a bounded number of 5,000 rows and reports all of them (NFR-2)', () => {
    render(table());
    // Header, about 11 visible rows and 10 overscanned rows.
    expect(screen.getAllByRole('row').length).toBeLessThan(25);
    expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '5001');
    expect(openButton(0)?.closest('tr')).toHaveAttribute('aria-rowindex', '2');

    act(() => scrollTableTo(container(), 2000 * ROW_HEIGHT));
    expect(openButton(0)).not.toBeInTheDocument();
    expect(openButton(2000)?.closest('tr')).toHaveAttribute('aria-rowindex', '2002');
    expect(openButton(1990)).toBeInTheDocument();
    expect(screen.getAllByRole('row').length).toBeLessThan(35);
  });

  it('keeps the focused row mounted and keyboard operable after scrolling (NFR-7)', () => {
    render(table());
    act(() => openButton(3)?.focus());
    act(() => scrollTableTo(container(), 2000 * ROW_HEIGHT));
    expect(openButton(3)).toHaveFocus();
    expect(openButton(2)).not.toBeInTheDocument();
  });

  it('keeps the scroll position when rows are appended or updated (FR-12, FR-19)', () => {
    const volumes = makeVolumes(100);
    const { rerender } = render(table(volumes));
    const scrolled = container();
    act(() => scrollTableTo(scrolled, 40 * ROW_HEIGHT));

    rerender(table(makeVolumes(150)));
    rerender(table(makeVolumes(150).map((v, i) => (i === 40 ? makeVolume(40, { reviewed: true }) : v))));

    expect(container()).toBe(scrolled);
    expect(scrolled.scrollTop).toBe(40 * ROW_HEIGHT);
    expect(openButton(40)?.closest('tr')).toHaveTextContent('Reviewed');
  });

  it('reserves the measured header height when scrolling a row into view (NFR-7)', () => {
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'THEAD' ? 45 : ROW_HEIGHT;
    });
    render(table());
    // The header and 4 px for the focus ring.
    expect(container().style.scrollPaddingTop).toBe('49px');
  });

  it('follows later changes of the header height until it unmounts (NFR-7, NFR-13)', () => {
    const observers: HeaderObserver[] = [];
    class HeaderObserver implements ResizeObserver {
      target: Element | null = null;
      disconnect = vi.fn();
      unobserve = vi.fn();
      callback: ResizeObserverCallback;
      constructor(callback: ResizeObserverCallback) {
        this.callback = callback;
        observers.push(this);
      }
      observe(target: Element) {
        this.target = target;
      }
      resize() {
        this.callback([], this);
      }
    }
    vi.stubGlobal('ResizeObserver', HeaderObserver);
    onTestFinished(() => void vi.unstubAllGlobals());

    let headerHeight = 53;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.tagName === 'THEAD' ? headerHeight : ROW_HEIGHT;
    });
    const { unmount } = render(table());
    const observer = observers.find((candidate) => candidate.target?.tagName === 'THEAD');
    expect(container().style.scrollPaddingTop).toBe('57px');

    headerHeight = 74;
    act(() => observer?.resize());
    expect(container().style.scrollPaddingTop).toBe('78px');
    expect(observer?.disconnect).not.toHaveBeenCalled();

    unmount();
    expect(observer?.disconnect).toHaveBeenCalledOnce();
  });

  it('returns to the top on a filter change (FR-17)', async () => {
    render(<VolumeReviewPanel />);
    act(() => scrollTableTo(container(), 200));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Volume view' }), 'Supported');
    expect(container().scrollTop).toBe(0);
  });
});
