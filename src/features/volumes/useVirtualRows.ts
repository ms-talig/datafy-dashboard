import { defaultRangeExtractor, useVirtualizer, type Range } from '@tanstack/react-virtual';
import { useCallback, useState, type RefObject } from 'react';
import type { VolumeId, VolumeItem } from '../../../shared/domain/types.ts';

const ESTIMATED_ROW_HEIGHT = 58;
const OVERSCAN = 10;

/** The default overscanned range plus the pinned (focused) row, in order (D6-4). */
export function rangeExtractor(range: Range, pinnedIndex: number): number[] {
  const indexes = defaultRangeExtractor(range);
  if (pinnedIndex < 0 || pinnedIndex >= range.count || indexes.includes(pinnedIndex)) return indexes;
  return [...indexes, pinnedIndex].sort((a, b) => a - b);
}

/** Virtualization state of the volumes table (D3-8, D6-3). */
export function useVirtualRows(rows: readonly VolumeItem[], scrollRef: RefObject<HTMLDivElement | null>) {
  const [focusedId, setFocusedId] = useState<VolumeId | null>(null);
  const [headerHeight, setHeaderHeight] = useState(0);
  // The sticky header precedes the rows inside the scroll container. Its height changes
  // when its labels wrap differently, so it is observed for as long as it is mounted.
  const headerRef = useCallback((node: HTMLTableSectionElement | null) => {
    if (!node) return;
    // React bails out when the height is unchanged.
    const measure = () => setHeaderHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node, { box: 'border-box' });
    return () => observer.disconnect();
  }, []);
  const pinnedIndex = focusedId === null ? -1 : rows.findIndex((row) => row.id === focusedId);

  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => ESTIMATED_ROW_HEIGHT,
    overscan: OVERSCAN,
    getItemKey: useCallback((index: number) => rows[index]?.id ?? index, [rows]),
    rangeExtractor: useCallback((range: Range) => rangeExtractor(range, pinnedIndex), [pinnedIndex]),
    scrollMargin: headerHeight,
    scrollPaddingStart: headerHeight,
  });

  const items = virtualizer.getVirtualItems();
  // Heights of the unmounted stretches before each mounted row and after the last one.
  const gaps = items.map((item, position) =>
    position === 0 ? item.start - headerHeight : item.start - items[position - 1].end,
  );
  const last = items.at(-1);
  const bottomGap = last ? virtualizer.getTotalSize() - (last.end - headerHeight) : 0;

  return {
    headerRef,
    headerHeight,
    items,
    gaps,
    bottomGap,
    measureRef: virtualizer.measureElement,
    /** Last row inside the viewport, excluding overscan. */
    visibleEndIndex: virtualizer.range?.endIndex ?? null,
    setFocusedId,
  };
}
