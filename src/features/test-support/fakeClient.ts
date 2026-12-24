// Reactive test double of src/client/index.ts. Each hook subscribes to its own
// slice, so tests can also observe which parts of the screen update.
import { useSyncExternalStore } from 'react';
import { vi } from 'vitest';
import type {
  FleetStatistics,
  FleetUtilizationHistory,
  TimeRange,
  UtilizationSample,
  VolumeFilter,
  VolumeId,
  VolumeInfo,
} from '../../../shared/domain/types.ts';
import type {
  ClientError,
  ClientModule,
  LoadState,
  PageState,
  VolumeListView,
} from '../../contracts/client.ts';
import { makeFleetHistory, makeSamples, makeVolumes, statistics, toItem } from './fixtures.ts';

export const calls = {
  setFilter: vi.fn<(filter: VolumeFilter) => void>(),
  selectVolume: vi.fn<(id: VolumeId | null) => void>(),
  submit: vi.fn<(id: VolumeId, note: string) => void>(),
  loadMore: vi.fn<() => void>(),
  retryMore: vi.fn<() => void>(),
  listRetry: vi.fn<() => void>(),
  pageRetry: vi.fn<() => void>(),
  useVolumeList: vi.fn<(filter: VolumeFilter) => void>(),
  useFleetHistory: vi.fn<(range: TimeRange) => void>(),
  useVolumeHistory: vi.fn<(id: VolumeId, range: TimeRange) => void>(),
};

export const ready = <T>(data: T): LoadState<T> => ({ status: 'ready', data });
export const loading = <T>(): LoadState<T> => ({ status: 'loading' });
export const failed = <T>(retry = vi.fn(), error = serverError): LoadState<T> => ({
  status: 'error',
  error,
  retry,
});

export const serverError: ClientError = { code: 'SERVER_ERROR', message: 'The server failed.' };

export function listOf(
  volumes: VolumeInfo[],
  overrides: Partial<VolumeListView> = {},
): LoadState<VolumeListView> {
  return ready({
    rows: volumes.map(toItem),
    totalMatching: volumes.length,
    hasMore: false,
    nextPageState: 'idle',
    loadMore: calls.loadMore,
    retryMore: calls.retryMore,
    ...overrides,
  });
}

interface State {
  page: PageState;
  filter: VolumeFilter;
  selectedId: VolumeId | null;
  drafts: Record<VolumeId, string>;
  lists: Partial<Record<VolumeFilter, LoadState<VolumeListView>>>;
  statistics: LoadState<FleetStatistics>;
  fleet: Record<TimeRange, LoadState<FleetUtilizationHistory>>;
  volumes: Record<VolumeId, LoadState<VolumeInfo>>;
  histories: Record<string, LoadState<UtilizationSample[]>>;
  savingId: VolumeId | null;
  errors: Record<VolumeId, ClientError | null>;
}

function initialState(): State {
  const volumes = makeVolumes();
  return {
    page: 'ready',
    filter: 'all',
    selectedId: null,
    drafts: {},
    lists: {
      all: listOf(volumes),
      Supported: listOf(volumes.filter((v) => v.eligibility === 'Supported')),
      'Pending Setup': listOf(volumes.filter((v) => v.eligibility === 'Pending Setup')),
      Unsupported: listOf(volumes.filter((v) => v.eligibility === 'Unsupported')),
    },
    statistics: ready(statistics),
    fleet: { '3h': ready(makeFleetHistory(7)), '24h': ready(makeFleetHistory(49)) },
    volumes: Object.fromEntries(volumes.map((v) => [v.id, ready(v)])),
    histories: Object.fromEntries(
      volumes.flatMap((v) => [
        [`${v.id}:3h`, ready(makeSamples(7))],
        [`${v.id}:24h`, ready(makeSamples(49))],
      ]),
    ),
    savingId: null,
    errors: {},
  };
}

let state = initialState();
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

function useSlice<T>(select: (current: State) => T): T {
  return useSyncExternalStore(subscribe, () => select(state));
}

/** Changes the fake server and UI state; wrap in act() once components are mounted. */
export function setState(patch: Partial<State> | ((current: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  listeners.forEach((listener) => listener());
}

export const getState = () => state;

export function resetFake() {
  state = initialState();
  listeners.clear();
  Object.values(calls).forEach((call) => call.mockClear());
}

/** Completes the pending save as the server would, including the cache updates. */
export function succeedSave() {
  setState((current) => {
    const id = current.savingId;
    const details = id === null ? undefined : current.volumes[id];
    if (id === null || details?.status !== 'ready') return {};
    const saved: VolumeInfo = {
      ...details.data,
      reviewed: true,
      reviewNote: (current.drafts[id] ?? '').trim(),
      reviewedBy: 'Automation',
      reviewedAt: '2026-12-15T09:21:01Z',
    };
    const lists = Object.fromEntries(
      Object.entries(current.lists).map(([filter, list]) => [
        filter,
        list.status === 'ready'
          ? ready({
              ...list.data,
              rows: list.data.rows.map((row) => (row.id === id ? toItem(saved) : row)),
            })
          : list,
      ]),
    );
    const drafts = { ...current.drafts };
    delete drafts[id];
    const stats = current.statistics;
    return {
      savingId: null,
      drafts,
      lists,
      volumes: { ...current.volumes, [id]: ready(saved) },
      statistics:
        stats.status === 'ready'
          ? ready({ ...stats.data, needsReview: stats.data.needsReview - 1 })
          : stats,
    };
  });
}

export function failSave(error: ClientError = serverError) {
  setState((current) =>
    current.savingId === null
      ? {}
      : { savingId: null, errors: { ...current.errors, [current.savingId]: error } },
  );
}

const actions = {
  setFilter(filter: VolumeFilter) {
    calls.setFilter(filter);
    setState({ filter });
  },
  selectVolume(id: VolumeId | null) {
    calls.selectVolume(id);
    setState((s) => ({ selectedId: id, drafts: id === s.selectedId ? s.drafts : {} }));
  },
};

const retryPage = () => calls.pageRetry();

export const clientModule: Omit<ClientModule, 'readConfig' | 'createAppStore'> = {
  useInitialPageData: () => ({ state: useSlice((s) => s.page), retry: retryPage }),
  useVolumeList(filter) {
    calls.useVolumeList(filter);
    return useSlice((s) => s.lists[filter]) ?? { status: 'loading' };
  },
  useStatistics: () => useSlice((s) => s.statistics),
  useFleetHistory(range) {
    calls.useFleetHistory(range);
    return useSlice((s) => s.fleet[range]);
  },
  useVolume(id) {
    return useSlice((s) => s.volumes[id]) ?? { status: 'loading' };
  },
  useVolumeHistory(id, range) {
    calls.useVolumeHistory(id, range);
    return useSlice((s) => s.histories[`${id}:${range}`]) ?? { status: 'loading' };
  },
  useSelectedFilter: () => useSlice((s) => s.filter),
  useSelectedVolumeId: () => useSlice((s) => s.selectedId),
  useVolumeReviewActions: () => actions,
  useVolumeDraft(id) {
    return {
      draft: useSlice((s) => s.drafts[id] ?? ''),
      setDraft: (note) => setState((s) => ({ drafts: { ...s.drafts, [id]: note } })),
    };
  },
  useReviewSubmission(id) {
    return {
      isSaving: useSlice((s) => s.savingId === id),
      error: useSlice((s) => s.errors[id] ?? null),
      submit(note) {
        if (state.savingId !== null) return;
        calls.submit(id, note);
        setState((s) => ({ savingId: id, errors: { ...s.errors, [id]: null } }));
      },
    };
  },
  useReviewSaveStatus() {
    const savingVolumeId = useSlice((s) => s.savingId);
    return { isSaving: savingVolumeId !== null, savingVolumeId };
  },
};
