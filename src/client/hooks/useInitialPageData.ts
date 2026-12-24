// The page-level state from the three initial reads (D3-14, IF-15). Once they
// have all succeeded it is 'ready' or 'empty' for the life of the store, so a
// later request keeps its own states (FR-46).
import { skipToken } from '@reduxjs/toolkit/query';
import { useCallback } from 'react';
import type { InitialPageData, PageState } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { useAppDispatch, useAppSelector, useStoreContext } from '../store/store.ts';
import { useSelectedFilter } from './useSelectedFilter.ts';

/** The fleet range a page starts with (A5-1). */
const INITIAL_RANGE = '3h';

export function useInitialPageData(): InitialPageData {
  const dispatch = useAppDispatch();
  const { pageLoad } = useStoreContext();
  const filter = useSelectedFilter();
  // Read through the store so that the page rerenders when the last read lands.
  const isLoaded = useAppSelector(
    () => pageLoad.list && pageLoad.statistics && pageLoad.fleetHistory,
  );

  // Subscribed here too, because the views are not all rendered in every state.
  const statistics = api.useGetStatisticsQuery();
  const history = api.useGetFleetHistoryQuery(INITIAL_RANGE);
  const list = api.useListVolumesInfiniteQuery(isLoaded ? skipToken : { filter });

  const retry = useCallback(() => {
    const options = { forceRefetch: true, subscribe: false };
    void dispatch(api.endpoints.listVolumes.initiate({ filter }, options));
    void dispatch(api.endpoints.getStatistics.initiate(undefined, options));
    void dispatch(api.endpoints.getFleetHistory.initiate(INITIAL_RANGE, options));
  }, [dispatch, filter]);

  let state: PageState = 'loading';
  if (isLoaded) state = statistics.data?.totalVolumes === 0 ? 'empty' : 'ready';
  else if (statistics.isError || history.isError || list.isError) state = 'error';

  return { state, retry };
}
