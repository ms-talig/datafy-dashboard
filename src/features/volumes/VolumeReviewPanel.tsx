import { useRef, type ComponentProps } from 'react';
import {
  useInitialPageData,
  useReviewSaveStatus,
  useSelectedFilter,
  useSelectedVolumeId,
  useStatistics,
  useVolumeList,
  useVolumeReviewActions,
} from '../../client/index.ts';
import type { VolumeId } from '../../../shared/domain/types.ts';
import { VolumeDetailsDrawer } from '../drawer/VolumeDetailsDrawer.tsx';
import { VolumesTable } from './VolumesTable.tsx';
import { VolumesToolbar } from './VolumesToolbar.tsx';

/** Container of the toolbar, table and drawer (C-6). */
export function VolumeReviewPanel() {
  const filter = useSelectedFilter();
  const selectedId = useSelectedVolumeId();
  const { setFilter, selectVolume } = useVolumeReviewActions();
  const currentList = useVolumeList(filter);
  const currentStatistics = useStatistics();
  const page = useInitialPageData();
  // Until the whole page is ready, the toolbar and table follow the page's state (FR-46, FR-48).
  const isPageReady = page.state === 'ready' || page.state === 'empty';
  const statistics: typeof currentStatistics = isPageReady ? currentStatistics : { status: 'loading' };
  let list: ComponentProps<typeof VolumesTable>['list'] = currentList;
  if (page.state === 'loading') list = { status: 'loading' };
  // The single Retry of the page; it reloads all initial data.
  if (page.state === 'error') list = { status: 'error', retry: page.retry };
  const { isSaving } = useReviewSaveStatus();
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // An empty account and an empty filter result differ (FR-47).
  const emptyMessage =
    statistics.status === 'ready' && statistics.data.totalVolumes === 0
      ? 'No volumes are available in this account.'
      : 'No volumes match this view.';

  // Opening, switching and closing are all ignored while a review is saved (FR-44).
  const select = (id: VolumeId | null) => {
    if (!isSaving) selectVolume(id);
  };

  // The volume's link-button as currently mounted, otherwise the table (D3-13).
  const getReturnFocusTarget = () => {
    const container = scrollContainerRef.current;
    if (!container) return null;
    const buttons = [...container.querySelectorAll<HTMLElement>('[data-volume-id]')];
    return buttons.find((button) => button.dataset.volumeId === selectedId) ?? container;
  };

  return (
    <>
      <VolumesToolbar
        filter={filter}
        statistics={statistics.status === 'ready' ? statistics.data : null}
        onFilterChange={setFilter}
      />
      {/* Keyed by filter: a filter change restarts scroll position and measurements (FR-17). */}
      <VolumesTable
        key={filter}
        list={list}
        emptyMessage={emptyMessage}
        onOpenVolume={select}
        scrollContainerRef={scrollContainerRef}
      />
      {selectedId !== null && (
        <VolumeDetailsDrawer
          volumeId={selectedId}
          onClose={() => select(null)}
          getReturnFocusTarget={getReturnFocusTarget}
        />
      )}
    </>
  );
}
