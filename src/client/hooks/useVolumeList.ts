// The volume list of one filter as a LoadState (IF-15, FR-16 to FR-20).
import { useCallback, useMemo } from 'react';
import type { VolumeFilter } from '../../../shared/domain/types.ts';
import type { LoadState, NextPageState, VolumeListView } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { toLoadState } from './loadState.ts';

export function useVolumeList(filter: VolumeFilter): LoadState<VolumeListView> {
  const {
    currentData,
    isFetching,
    isFetchingNextPage,
    isFetchNextPageError,
    isError,
    error,
    hasNextPage,
    fetchNextPage,
    refetch,
  } = api.useListVolumesInfiniteQuery({ filter });

  const rows = useMemo(() => currentData?.pages.flatMap((page) => page.items), [currentData]);

  // A call that races ahead of the rerender joins the running request.
  const loadMore = useCallback(() => {
    if (!isFetching && !isFetchNextPageError && hasNextPage) void fetchNextPage();
  }, [isFetching, isFetchNextPageError, hasNextPage, fetchNextPage]);
  // The loaded pages are unchanged, so this sends the failed cursor again.
  const retryMore = useCallback(() => void fetchNextPage(), [fetchNextPage]);

  const lastPage = currentData?.pages.at(-1);
  let nextPageState: NextPageState = 'idle';
  if (isFetchingNextPage) nextPageState = 'loading';
  else if (isFetchNextPageError) nextPageState = 'error';

  const view =
    rows && lastPage
      ? {
          rows,
          totalMatching: lastPage.totalMatching,
          hasMore: lastPage.nextCursor !== null,
          nextPageState,
          loadMore,
          retryMore,
        }
      : undefined;

  return toLoadState({ currentData: view, isFetching, isError, error }, () => void refetch());
}
