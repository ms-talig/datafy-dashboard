import { Fragment, useEffect, type RefObject } from 'react';
import type { VolumeId, VolumeItem } from '../../../shared/domain/types.ts';
import type { LoadState, VolumeListView } from '../../contracts/client.ts';
import { EmptyState, RetryState, Skeleton } from '../../ui/index.ts';
import a11y from '../a11y.module.css';
import { TableLoadMore } from './TableLoadMore.tsx';
import { TableResultCount } from './TableResultCount.tsx';
import { useVirtualRows } from './useVirtualRows.ts';
import { VolumeRow } from './VolumeRow.tsx';
import styles from './VolumesTable.module.css';

const COLUMNS = [
  { label: 'Volume', className: styles.colVolume },
  { label: 'Instance ID', className: styles.colInstance, cellClassName: styles.instanceCell },
  { label: 'Current Size', className: styles.colSize },
  { label: 'Utilization', className: styles.colUtilization },
  { label: 'Eligibility', className: styles.colEligibility },
  { label: 'AutoScale', className: styles.colAutoScale },
  { label: 'Review status', className: styles.colReview },
];

const NO_ROWS: VolumeItem[] = [];
/** The next page is requested when this many loaded rows or fewer remain below the viewport (D6-1). */
const PREFETCH_ROWS = 50;
const SKELETON_ROWS = 5;
/** Room for the focus ring between a focused link and the sticky header. */
const FOCUS_RING_CLEARANCE = 4;

function SpacerRow({ height }: { height: number }) {
  if (height <= 0) return null;
  return (
    <tr aria-hidden="true">
      <td colSpan={COLUMNS.length} className={styles.spacer} style={{ height }} />
    </tr>
  );
}

/** The table shows every failure alike, so it needs only the retry. */
type TableState =
  | Exclude<LoadState<VolumeListView>, { status: 'error' }>
  | { status: 'error'; retry(): void };

interface VolumesTableProps {
  list: TableState;
  emptyMessage: string;
  onOpenVolume(id: VolumeId): void;
  /** The focusable scroll container, also the focus fallback of the drawer. */
  scrollContainerRef: RefObject<HTMLDivElement | null>;
}

export function VolumesTable({ list, emptyMessage, onOpenVolume, scrollContainerRef }: VolumesTableProps) {
  const rows = list.status === 'ready' ? list.data.rows : NO_ROWS;
  const { headerRef, headerHeight, items, gaps, bottomGap, measureRef, visibleEndIndex, setFocusedId } =
    useVirtualRows(rows, scrollContainerRef);

  const data = list.status === 'ready' ? list.data : null;
  const canLoadMore = data !== null && data.hasMore && data.nextPageState === 'idle';
  const nearEnd = visibleEndIndex !== null && rows.length - 1 - visibleEndIndex <= PREFETCH_ROWS;
  const loadMore = data?.loadMore;
  useEffect(() => {
    if (canLoadMore && nearEnd) loadMore?.();
  }, [canLoadMore, nearEnd, rows.length, loadMore]);

  return (
    <div className={styles.card}>
      <div
        ref={scrollContainerRef}
        className={styles.scroll}
        role="region"
        aria-label="Volumes table"
        tabIndex={-1}
        data-table-scroll=""
        // Focusing a row scrolls it clear of the sticky header (NFR-7).
        style={{ scrollPaddingTop: headerHeight + FOCUS_RING_CLEARANCE }}
      >
        <table
          className={styles.table}
          // All matching rows plus the header, not only the mounted ones.
          aria-rowcount={list.status === 'ready' ? list.data.totalMatching + 1 : undefined}
        >
          <caption className={a11y.visuallyHidden}>Volumes</caption>
          <colgroup>
            {COLUMNS.map((column) => (
              <col key={column.label} className={column.className} />
            ))}
          </colgroup>
          <thead ref={headerRef}>
            <tr aria-rowindex={1}>
              {COLUMNS.map((column) => (
                <th key={column.label} scope="col" className={column.cellClassName}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.status === 'loading' &&
              Array.from({ length: SKELETON_ROWS }, (_, row) => (
                <tr key={row} aria-hidden="true">
                  {COLUMNS.map((column) => (
                    <td key={column.label}>
                      <Skeleton height={16} />
                    </td>
                  ))}
                </tr>
              ))}
            {items.map((item, position) => (
              <Fragment key={item.key}>
                <SpacerRow height={gaps[position]} />
                <VolumeRow
                  volume={rows[item.index]}
                  index={item.index}
                  rowRef={measureRef}
                  onOpenVolume={onOpenVolume}
                  onFocusChange={setFocusedId}
                />
              </Fragment>
            ))}
            <SpacerRow height={bottomGap} />
          </tbody>
        </table>
        {list.status === 'loading' && (
          <p role="status" className={a11y.visuallyHidden}>
            Loading volumes
          </p>
        )}
        {list.status === 'error' && (
          <div className={styles.error} style={{ minHeight: `calc(100% - ${headerHeight}px)` }}>
            <RetryState
              title="Unable to load volumes"
              message="Something went wrong. Please try again."
              onRetry={list.retry}
            />
          </div>
        )}
        {data && rows.length === 0 && <EmptyState message={emptyMessage} />}
        {data && <TableLoadMore state={data.nextPageState} onRetry={data.retryMore} />}
      </div>
      <p className={styles.note}>
        Saving a review keeps eligibility and AutoScale status unchanged and changes nothing in AWS.
      </p>
      {list.status === 'ready' && (
        <TableResultCount loadedCount={rows.length} totalMatching={list.data.totalMatching} />
      )}
    </div>
  );
}
