// Public API of the client data module, src/client/index.ts (IF-12, IF-14, IF-15).
import type { Store } from '@reduxjs/toolkit';
import type { ApiErrorCode, RequestContext } from '../../shared/api/contracts.ts';
import type {
  FleetStatistics,
  FleetUtilizationHistory,
  TimeRange,
  UtilizationSample,
  VolumeFilter,
  VolumeId,
  VolumeInfo,
  VolumeItem,
} from '../../shared/domain/types.ts';

export type ClientErrorCode =
  | ApiErrorCode
  | 'NETWORK_ERROR'
  | 'TIMEOUT_ERROR'
  | 'INVALID_RESPONSE';

export interface ClientError {
  code: ClientErrorCode;
  message: string;
  /** HTTP status, when a response was received. */
  status?: number;
}

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ClientError; retry(): void }
  | { status: 'ready'; data: T };

export type NextPageState = 'idle' | 'loading' | 'error';

export interface VolumeListView {
  rows: VolumeItem[];
  totalMatching: number;
  hasMore: boolean;
  nextPageState: NextPageState;
  /** No-op while loading, after a failure (use retryMore) or when !hasMore. */
  loadMore(): void;
  /** Resends the failed cursor and keeps the loaded rows. */
  retryMore(): void;
}

export type PageState = 'loading' | 'error' | 'empty' | 'ready';

export interface InitialPageData {
  state: PageState;
  /** Refetches the first list page, statistics and fleet history in parallel. */
  retry(): void;
}

export interface ReviewSubmission {
  isSaving: boolean;
  error: ClientError | null;
  /** Ignored while saving. */
  submit(note: string): void;
}

export interface ReviewSaveStatus {
  isSaving: boolean;
  savingVolumeId: VolumeId | null;
}

export interface UIActions {
  setFilter(filter: VolumeFilter): void;
  /** Null closes the drawer. A change of volume discards the unsaved note (FR-26). */
  selectVolume(id: VolumeId | null): void;
  setDraft(id: VolumeId, note: string): void;
  clearDraft(id: VolumeId): void;
}

export interface VolumeDraft {
  draft: string;
  setDraft(note: string): void;
}

export type AppStore = Store;

export interface CreateAppStoreOptions {
  /** Origin put before the API_PATHS, for example "http://localhost:4000". Default: same origin. */
  baseUrl?: string;
}

/** Everything src/client/index.ts exports. */
export interface ClientModule {
  readConfig(url: URL): RequestContext;
  createAppStore(ctx: RequestContext, options?: CreateAppStoreOptions): AppStore;

  useInitialPageData(): InitialPageData;

  useVolumeList(filter: VolumeFilter): LoadState<VolumeListView>;
  useStatistics(): LoadState<FleetStatistics>;
  useFleetHistory(range: TimeRange): LoadState<FleetUtilizationHistory>;
  useVolume(id: VolumeId): LoadState<VolumeInfo>;
  useVolumeHistory(id: VolumeId, range: TimeRange): LoadState<UtilizationSample[]>;

  useSelectedFilter(): VolumeFilter;
  useSelectedVolumeId(): VolumeId | null;
  /** Stable references across renders. */
  useVolumeReviewActions(): Pick<UIActions, 'setFilter' | 'selectVolume'>;
  useVolumeDraft(id: VolumeId): VolumeDraft;

  useReviewSubmission(id: VolumeId): ReviewSubmission;
  useReviewSaveStatus(): ReviewSaveStatus;
}
