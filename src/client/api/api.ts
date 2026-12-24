// The RTK Query endpoints (IF-12). One module-level definition; each store
// keeps its own cache. No focus or reconnect refetch and no polling (D6-5).
import { createApi } from '@reduxjs/toolkit/query/react';
import {
  API_PATHS,
  LIST_PAGE_LIMIT,
  WIRE_FILTER_BY_FILTER,
  type ListVolumesResponse,
  type SaveReviewResult,
} from '../../../shared/api/contracts.ts';
import type {
  FleetStatistics,
  FleetUtilizationHistory,
  TimeRange,
  UtilizationSample,
  VolumeFilter,
  VolumeId,
  VolumeInfo,
} from '../../../shared/domain/types.ts';
import { baseQuery } from './baseQuery.ts';
import {
  isFleetHistory,
  isListResponse,
  isSaveReviewResult,
  isStatistics,
  isVolumeHistory,
  isVolumeInfo,
} from './validate.ts';

/** One save at a time, shared by the drawer and the table (D5-10). */
export const SAVE_REVIEW_KEY = 'saveReview';

export const api = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: ['Volume'],
  refetchOnFocus: false,
  refetchOnReconnect: false,
  refetchOnMountOrArgChange: false,
  endpoints: (build) => ({
    listVolumes: build.infiniteQuery<
      ListVolumesResponse,
      { filter: VolumeFilter },
      string | null
    >({
      infiniteQueryOptions: {
        initialPageParam: null,
        // Null ends the list (FR-16). The cursor is opaque and passed on unchanged.
        getNextPageParam: (lastPage) => lastPage.nextCursor,
        // One action never spans several separately timed requests (D6-6).
        refetchCachedPages: false,
      },
      query: ({ queryArg: { filter }, pageParam }) => ({
        path: API_PATHS.volumes,
        params: {
          filter: WIRE_FILTER_BY_FILTER[filter],
          limit: LIST_PAGE_LIMIT,
          ...(pageParam === null ? {} : { cursor: pageParam }),
        },
        isValid: isListResponse,
      }),
      providesTags: (result) =>
        result?.pages.flatMap((page) =>
          page.items.map(({ id }) => ({ type: 'Volume' as const, id })),
        ) ?? [],
      // Restart is explicit (listRestart.ts, D6-5).
      keepUnusedDataFor: 0,
    }),
    getStatistics: build.query<FleetStatistics, void>({
      query: () => ({ path: API_PATHS.fleetStatistics, isValid: isStatistics }),
      keepUnusedDataFor: 300,
    }),
    getFleetHistory: build.query<FleetUtilizationHistory, TimeRange>({
      query: (range) => ({
        path: API_PATHS.fleetHistory,
        params: { range },
        isValid: isFleetHistory,
      }),
      keepUnusedDataFor: 300,
    }),
    getVolume: build.query<VolumeInfo, VolumeId>({
      query: (id) => ({ path: API_PATHS.volume(id), isValid: isVolumeInfo }),
      providesTags: (_result, _error, id) => [{ type: 'Volume', id }],
      keepUnusedDataFor: 600,
    }),
    getVolumeHistory: build.query<UtilizationSample[], { id: VolumeId; range: TimeRange }>({
      query: ({ id, range }) => ({
        path: API_PATHS.volumeHistory(id),
        params: { range },
        isValid: isVolumeHistory,
      }),
      keepUnusedDataFor: 600,
    }),
    saveReview: build.mutation<SaveReviewResult, { id: VolumeId; note: string }>({
      query: ({ id, note }) => ({
        path: API_PATHS.volumeReview(id),
        method: 'POST',
        body: { note },
        isValid: isSaveReviewResult,
      }),
    }),
  }),
});
