// Restarts the list on a filter change (FR-17, D6-2, D6-7). In one synchronous
// step it aborts the list requests and drops every cached list, so no old page
// exists when the list hook subscribes again and requests the first page. The
// restart holds no subscription of its own.
import { uiSlice } from '../store/uiSlice.ts';
import type { AppThunk } from '../store/store.ts';
import { WIRE_FILTER_BY_FILTER } from '../../../shared/api/contracts.ts';
import type { VolumeFilter } from '../../../shared/domain/types.ts';
import { api } from './api.ts';

const FILTERS = Object.keys(WIRE_FILTER_BY_FILTER) as VolumeFilter[];

type CacheKey = Parameters<typeof api.internalActions.removeQueryResult>[0]['queryCacheKey'];

const dropCachedLists = (): AppThunk => (dispatch, getState) => {
  for (const [key, entry] of Object.entries(getState().api.queries)) {
    if (entry?.endpointName !== 'listVolumes') continue;
    // Internal to RTK Query, but the only way to drop one entry at once:
    // retention removes an unused entry later, on a timer. The keys of the
    // queries state are cache keys, typed there as plain strings.
    dispatch(api.internalActions.removeQueryResult({ queryCacheKey: key as CacheKey }));
  }
};

export const restartList =
  (filter: VolumeFilter): AppThunk =>
  (dispatch, getState) => {
    if (getState().volumeReviewUI.selectedFilter === filter) return;
    dispatch(uiSlice.actions.filterSelected(filter));
    for (const each of FILTERS) {
      dispatch(api.util.getRunningQueryThunk('listVolumes', { filter: each }))?.abort();
    }
    dispatch(dropCachedLists());
  };
