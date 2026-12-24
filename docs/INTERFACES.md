# Volume Review – Interfaces

Builds on REQUIREMENTS.md (FR-1–FR-66, NFR-1–NFR-19), ARCHITECTURE.md (C-1–C-21, D3-1–D3-17) and DATA_MODEL.md (D4-1–D4-10).

Domain types are imported from C-20 as defined in DATA_MODEL.md and are not redefined here: `VolumeId`, `ISODateTime`, `Eligibility`, `AutoScaleStatus`, `TimeRange`, `VolumeInfo`, `VolumeItem`, `UtilizationSample`, `FleetStatistics`, `FleetUtilizationHistory`, `Dataset`, `DatasetStore`, `VolumeFilter`, `VolumeTag`, `EligibilityNote`.

Page size, overscan, row measurement, cache lifetimes and performance targets belong to OPTIMIZATIONS.md (Q2-2, Q2-4, Q2-5, Q2-10).

## 1. Interface index

| ID | Interface | Sides | Requirements |
| --- | --- | --- | --- |
| IF-1 | Bootstrap and request context | C-15 → C-14 | FR-51–52, FR-66 |
| IF-2 | HTTP conventions: query parameters, statuses, error contract | C-14 ↔ C-17 | FR-39–40, FR-49, NFR-14 |
| IF-3 | Demo scenarios | C-14 → C-17 | FR-46–48, FR-52 |
| IF-4 | `GET /api/volumes` | C-14 ↔ C-17/C-18 | FR-7–10, FR-16–20, NFR-3 |
| IF-5 | `GET /api/fleet/statistics` | C-14 ↔ C-17/C-18 | FR-3–5, FR-7 |
| IF-6 | `GET /api/fleet/history` | C-14 ↔ C-17/C-18 | FR-28–32 |
| IF-7 | `GET /api/volumes/:id` | C-14 ↔ C-17/C-18 | FR-22–24, FR-39 |
| IF-8 | `GET /api/volumes/:id/history` | C-14 ↔ C-17/C-18 | FR-33–36 |
| IF-9 | `POST /api/volumes/:id/review` | C-14 ↔ C-17/C-18 | FR-37–45 |
| IF-10 | Withdrawn: dataset reset, removed after Version 1 (FU-4) | – | – |
| IF-11 | Server domain services, cursor codec and dataset stores | C-17 → C-18 → C-19 | FR-8–9, FR-49–50, NFR-15 |
| IF-12 | Client API layer: endpoints, cache identities, client errors | C-14 | NFR-4–5, NFR-14 |
| IF-13 | Review cache update | C-14 | FR-5, FR-12, FR-43, D3-11 |
| IF-14 | UI slice actions | C-16 | FR-17, FR-21, FR-26 |
| IF-15 | Feature hooks | Containers ↔ C-14/C-16 | FR-16–20, FR-26, FR-44–48 |
| IF-16 | Feature component contracts | C-1–C-12, C-15 | FR-1–48, FR-53–57, FR-65, NFR-7–11 |
| IF-17 | Shared UI contracts | C-13 | NFR-8, NFR-10–13 |
| IF-18 | Shared validation and formatting | C-20 | FR-38, FR-53–55, NFR-15 |

## 2. Bootstrap and request context (IF-1)

```ts
type ScenarioTarget =
  | 'initial'          // initial page loading
  | 'list-more'        // incremental list loading
  | 'details'          // volume details loading
  | 'fleet-history'    // fleet history loading (range change, A5-1)
  | 'volume-history'   // volume history loading
  | 'review';          // review submission

type Scenario =
  | 'normal'
  | 'empty'
  | `error-${ScenarioTarget}`
  | `delay-${ScenarioTarget}`;

// Fixed for the whole application session.
interface RequestContext {
  dataset: Dataset;     // default 'default'
  scenario: Scenario;   // default 'normal'
}

// Read once from the page URL: ?dataset=&scenario=
interface Bootstrap {
  readConfig(url: URL): RequestContext;           // once, at start-up
  createAppStore(ctx: RequestContext): AppStore;  // C-14 captures ctx here
}
```

- [x] C-15 reads `dataset` and `scenario` from the page URL once. Missing values take the defaults. C-15 does not validate values; the server does (IF-2).
- [x] C-15 passes the `RequestContext` to C-14 when the store is created. C-14 adds `dataset` and `scenario` to every application data request (IF-4 to IF-9). Hooks and components never pass them.
- [x] A dataset change is a new application start, with a new store and an empty cache (D3-4, A4-3).

## 3. HTTP conventions (IF-2)

JSON over HTTP, REST resources under `/api`.

**Query parameters**

| Parameter | Values | Default | Used by |
| --- | --- | --- | --- |
| `dataset` | `default`, `scale` | `default` | All |
| `scenario` | `normal`, `empty`, `error-{target}`, `delay-{target}` (IF-3) | `normal` | IF-4 to IF-9 |
| `filter` | `all`, `supported`, `pending-setup`, `unsupported` | `all` | IF-4 |
| `limit` | Positive integer | Implementation default (Q2-2) | IF-4 |
| `cursor` | Optional opaque string, issued by the server as `nextCursor`; omitted on the first page | None | IF-4 |
| `range` | `3h`, `24h` | `3h` | IF-6, IF-8 |

```ts
type WireFilter = 'all' | 'supported' | 'pending-setup' | 'unsupported';
// C-14 maps 'all' <-> 'all', 'Supported' <-> 'supported',
// 'Pending Setup' <-> 'pending-setup', 'Unsupported' <-> 'unsupported'.
```

**Error contract and statuses**

```ts
type ApiErrorCode =
  | 'INVALID_REQUEST'   // 400: invalid parameter (including cursor) or body format
  | 'INVALID_NOTE'      // 400: note fails FR-38
  | 'NOT_FOUND'         // 404: unknown volume ID
  | 'ALREADY_REVIEWED'  // 409: repeat review
  | 'SERVER_ERROR';     // 500: simulated or unexpected failure

interface ApiError {
  code: ApiErrorCode;
  message: string;      // understandable to the user (FR-40)
}
```

- [x] Successful reads and review submissions return 200 with the JSON body defined per endpoint. Every error returns its status with an `ApiError` body.
- [x] Express middleware reads and validates `dataset` and `scenario` on every request. Handlers validate their own parameters, including the cursor (IF-11). An invalid value returns 400 `INVALID_REQUEST`.
- [x] Order per request: parameter validation, then scenario simulation (IF-3), then the domain service (IF-11). An invalid request is therefore always rejected with 400, whatever the scenario.

## 4. Demo scenarios (IF-3)

The server simulates scenarios per request from the `scenario` parameter (A3-3). A scenario never changes a store (DATA_MODEL.md section 2). It is independent of `dataset` (FR-51–52).

| Target | Requests affected |
| --- | --- |
| `initial` | IF-4 without `cursor`, IF-5, and IF-6 with `range=3h` |
| `list-more` | IF-4 with a valid `cursor`; shown in Scale Mode, because Default Mode has a single page (D3-7) |
| `details` | IF-7 |
| `fleet-history` | IF-6 with `range=24h` (A5-1) |
| `volume-history` | IF-8, any range |
| `review` | IF-9 |

- [x] `error-{target}`: the targeted requests return 500 `SERVER_ERROR` after validation and before any domain call, so server data is never changed. Other requests behave normally.
- [x] `delay-{target}`: the targeted requests are delayed by a fixed duration (an implementation default, A5-2) and then handled normally.
- [x] `empty`: every data request is answered from an empty dataset view, with no volumes and `referenceTime` null:
  - IF-4 returns no items, with `totalMatching` 0 and `nextCursor` null.
  - IF-5 returns zero counts.
  - IF-6 returns `volumesWithData` 0 and no samples.
  - IF-7, IF-8 and IF-9 return 404 `NOT_FOUND` (A5-3).

## 5. Endpoints (IF-4 to IF-9)

```ts
// IF-4  GET /api/volumes?dataset&scenario&filter&limit[&cursor]  -> 200
interface ListVolumesResponse {
  items: VolumeItem[];         // at most `limit`, in fixture order
  totalMatching: number;       // all volumes matching the filter (FR-10)
  nextCursor: string | null;   // null: no more results
}

// IF-5  GET /api/fleet/statistics?dataset&scenario               -> 200 FleetStatistics
// IF-6  GET /api/fleet/history?dataset&scenario&range            -> 200 FleetUtilizationHistory
// IF-7  GET /api/volumes/:id?dataset&scenario                    -> 200 VolumeInfo
// IF-8  GET /api/volumes/:id/history?dataset&scenario&range      -> 200 UtilizationSample[]

// IF-9  POST /api/volumes/:id/review?dataset&scenario            -> 200 SaveReviewResult
interface SaveReviewBody { note: string; }   // the server accepts unknown input and validates it (FR-38)
interface SaveReviewResult {
  volume: VolumeInfo;   // authoritative updated volume
  needsReview: number;  // authoritative fleet count (D3-11)
}

```

| ID | Server responsibility | Errors |
| --- | --- | --- |
| IF-4 | Filter the whole dataset, then paginate in fixture order (FR-8–9). Without `cursor`, start at the first match. With `cursor`, start after the position it encodes (IF-11). `nextCursor` is null when the page ends at the last match. | 400 `INVALID_REQUEST` for an invalid `filter`, `limit` or `cursor` |
| IF-5 | Statistics over the whole dataset, independent of filter and loaded rows (FR-4) | — |
| IF-6 | Per-timestamp aggregate inside the range (FR-29–30); `volumesWithData` counts volumes with at least one sample in the range | 400 for an invalid `range` |
| IF-7 | `VolumeInfo` without history | 404 |
| IF-8 | The volume's samples inside the range, ascending by `at` | 400, 404 |
| IF-9 | Validate and save the review fields only (FR-41–42). Precedence: 404, then 409, then 400 `INVALID_NOTE` (A5-4). A malformed JSON body returns 400 `INVALID_REQUEST`. | 400, 404, 409, 500 |

- [x] Ranges are inclusive at both ends: a sample is included when `referenceTime − range ≤ at ≤ referenceTime` (D4-5). For 3h this yields 7 samples at 30-minute spacing.

## 6. Server services, cursor and storage (IF-11)

```ts
interface DatasetRepository {
  get(dataset: Dataset): DatasetStore;
  empty(): DatasetStore;            // view for the 'empty' scenario; never stored
}

// Opaque to the client; only C-18 reads it (A5-6).
interface CursorPayload {
  v: 1;                             // format version
  dataset: Dataset;
  filter: VolumeFilter;
  afterId: VolumeId;                // last volume ID returned on the previous page
}

interface CursorCodec {
  encode(payload: CursorPayload): string;
  decode(
    raw: string,
    expected: { dataset: Dataset; filter: VolumeFilter; store: DatasetStore }
  ): CursorPayload;                 // throws DomainError INVALID_REQUEST
}

interface ListQuery {
  filter: VolumeFilter;             // domain value, mapped from the wire by C-17
  limit: number;
  after: CursorPayload | null;      // null: first page
}

// Thrown by domain services; C-17 maps code to status (IF-2).
interface DomainError { code: ApiErrorCode; message: string; }

interface DomainServices {
  list(dataset: Dataset, store: DatasetStore, query: ListQuery): ListVolumesResponse;
  statistics(store: DatasetStore): FleetStatistics;
  fleetHistory(store: DatasetStore, range: TimeRange): FleetUtilizationHistory;
  details(store: DatasetStore, id: VolumeId): VolumeInfo;
  volumeHistory(store: DatasetStore, id: VolumeId, range: TimeRange): UtilizationSample[];
  saveReview(store: DatasetStore, id: VolumeId, note: unknown): SaveReviewResult;
}

// Used by C-17 handlers.
interface ScenarioSimulator {
  apply(scenario: Scenario, target: ScenarioTarget): Promise<void>; // delays or throws SERVER_ERROR
}
```

- [x] **Cursor validation (C-18 `CursorCodec.decode`).** A cursor is rejected with `INVALID_REQUEST` (400) unless all of these hold:
  - it is a non-empty string that decodes to a well-formed `CursorPayload` of a supported version;
  - its `dataset` equals the request's `dataset`;
  - its `filter` equals the request's `filter`;
  - `afterId` exists in the store and matches that filter.
- [x] **Handler order for IF-4 (C-17):**
  - validate `dataset`, `scenario`, `filter` and `limit`;
  - decode the cursor;
  - apply the scenario, where a cursor present means the `list-more` target;
  - call `list`.
  - Because the cursor is checked before simulation, an invalid cursor is always 400.
- [x] **`list` (C-18):** filters the whole store in fixture order. It returns up to `limit` items, starting after `after.afterId`, or from the first match when `after` is null. It encodes `nextCursor` from the last returned item, or returns null when no match follows. Eligibility is never changed by a review (FR-42), so the filtered order and the cursors stay stable (FR-9, FR-18).
- [x] C-18 has no HTTP or scenario knowledge and is unit-testable, including the cursor codec (NFR-15, D3-3). C-17 resolves the store (`get` or `empty`), the scenario target and the status mapping.
- [x] C-21 test mocks implement the same HTTP contracts (IF-4 to IF-9) for automated client tests only.

## 7. Client API layer (IF-12, IF-13)

```ts
type ClientErrorCode =
  | ApiErrorCode         // server error: original code and message preserved
  | 'NETWORK_ERROR'      // request could not reach the server
  | 'TIMEOUT_ERROR'      // no response within the client timeout (A5-2)
  | 'INVALID_RESPONSE';  // body or status not matching the contract

interface ClientError {
  code: ClientErrorCode;
  message: string;
  status?: number;       // HTTP status when a response was received
}

// RTK Query endpoints. ctx is attached by the base query (IF-1).
interface ApiEndpoints {
  listVolumes: InfiniteQuery<
    { filter: VolumeFilter },    // cache identity: filter only (D3-7)
    ListVolumesResponse,
    string | null                // pageParam = cursor; initialPageParam null; next = lastPage.nextCursor
  >;
  getStatistics: Query<void, FleetStatistics>;
  getFleetHistory: Query<TimeRange, FleetUtilizationHistory>;
  getVolume: Query<VolumeId, VolumeInfo>;                           // provides tag Volume:id
  getVolumeHistory: Query<{ id: VolumeId; range: TimeRange }, UtilizationSample[]>;
  saveReview: Mutation<{ id: VolumeId; note: string }, SaveReviewResult>;
}
// Query, InfiniteQuery and Mutation are illustrative shorthands for the RTK Query endpoint definitions.

interface VolumeCacheTag { type: 'Volume'; id: VolumeId; }  // provided by getVolume and by each list page per item

const SAVE_REVIEW_KEY = 'saveReview';  // shared mutation cache key (D5-10)
```

- [x] C-14 is the only client code that knows the transport. It normalizes every failure into `ClientError` (D5-7). Generated hooks expose `ClientError` only.
- [x] **Cursor handling (C-14):**
  - The cursor is the infinite query's page parameter, never part of its cache identity.
  - It is sent only when not null.
  - It is taken unchanged from the previous page's `nextCursor`, and the client never builds or inspects it.
  - A null `nextCursor` ends loading (FR-16).
- [x] **Filter change:** `setFilter` restarts the new filter's entry. Any pages previously loaded for that filter are discarded, and the first page is requested without a cursor (FR-17). Superseded responses stay in their own entries and are never shown (D3-15, NFR-4).
- [x] The same cursor is never requested twice concurrently, and pages are appended in order without duplicates (FR-18).
- [x] **Rejected cursor:** a next-page request rejected with `INVALID_REQUEST` follows FR-20. The loaded rows are kept and `nextPageState` becomes `'error'`; `retryMore` resends the same cursor (A5-7).
- [x] `limit` is a C-14 constant chosen so that Default Mode's first page holds every volume (D3-7). Its value is set in OPTIMIZATIONS.md (Q2-2).

**IF-13 Review cache update**

```ts
interface ReviewCacheUpdater {
  apply(result: SaveReviewResult): void;
}
```

- [x] On a fulfilled `saveReview`, C-14 applies one batch of updates and refetches nothing (D3-11):
  - every cached list page containing `result.volume.id` (found by `Volume` tag) is updated with the `VolumeItem` projection;
  - the `getVolume` entry is updated with `result.volume`;
  - `getStatistics.needsReview` is set to `result.needsReview`.
- [x] Loaded pages, their cursors, scroll position, charts, `totalVolumes` and eligibility counts are unchanged (FR-5, FR-12).

## 8. UI slice actions (IF-14)

The state shape is `VolumeReviewUIState` (DATA_MODEL.md section 4).

```ts
interface UIActions {
  setFilter(filter: VolumeFilter): void;          // FR-17; restarts the list (IF-12)
  selectVolume(id: VolumeId | null): void;        // null closes the drawer (D3-6); a change discards the unsaved note (FR-26)
  setDraft(id: VolumeId, note: string): void;     // FR-26
  clearDraft(id: VolumeId): void;                 // after a successful save only
}
```

- [x] The slice holds no mutation state and no cursor. Containers do not dispatch `selectVolume` while a save is pending (D5-10).

## 9. Feature hooks (IF-15)

```ts
type LoadState<T> =
  | { status: 'loading' }
  | { status: 'error'; error: ClientError; retry(): void }
  | { status: 'ready'; data: T };

type NextPageState = 'idle' | 'loading' | 'error';

interface VolumeListView {
  rows: VolumeItem[];              // flattened pages
  totalMatching: number;
  hasMore: boolean;                // last page's nextCursor !== null
  nextPageState: NextPageState;
  loadMore(): void;                // no-op while loading or when !hasMore
  retryMore(): void;               // FR-20; resends the same cursor; keeps loaded rows
}

type PageState = 'loading' | 'error' | 'empty' | 'ready';

interface InitialPageData {
  state: PageState;                // derived per D3-14
  retry(): void;                   // refetches first list page, statistics and fleet history in parallel
}

interface ReviewSubmission {
  isSaving: boolean;               // pending and submitted for this volume
  error: ClientError | null;       // last failure for this volume only
  submit(note: string): void;      // ignored while saving
}

interface ReviewSaveStatus {
  isSaving: boolean;
  savingVolumeId: VolumeId | null;
}

interface FeatureHooks {
  useInitialPageData(): InitialPageData;                          // C-2
  useVolumeList(filter: VolumeFilter): LoadState<VolumeListView>; // C-6
  useReviewSubmission(id: VolumeId): ReviewSubmission;            // C-9
  useReviewSaveStatus(): ReviewSaveStatus;                        // C-6, C-9
  useVolumeDraft(id: VolumeId): { draft: string; setDraft(note: string): void }; // C-11
}
```

- [x] `useReviewSubmission` and `useReviewSaveStatus` read the same `saveReview` mutation through `SAVE_REVIEW_KEY`. Status and error apply only when the mutation's submitted ID equals the given ID (D3-10). On success, `useReviewSubmission` dispatches `clearDraft(id)`. On failure, the draft is kept (FR-26, FR-45). C-11 shows a failure only for a save made since the drawer was opened.
- [x] `useInitialPageData` derives the page state from the initial list page, statistics and fleet history (D3-14). Its `retry` is the page's single Retry (FR-48). After the page is ready, every later request keeps its own `LoadState` and retry (FR-46).
- [x] Simple reads use the generated hooks directly: `useGetStatisticsQuery`, `useGetFleetHistoryQuery`, `useGetVolumeQuery` and `useGetVolumeHistoryQuery`, wrapped into `LoadState` by a shared adapter.

## 10. Feature component contracts (IF-16)

Presentational components receive data and callbacks through props only. Containers use the hooks of IF-15. Formatting uses IF-18; a null value renders "N/A" (FR-53).

The types in this section and in IF-17 are the approved design. The implementation refined some props, for example nullable statistics while loading, `getReturnFocusTarget` on ModalDrawer, and `tone` and `height` on charts. The current types are in `src/contracts/` and in the components.

| Component | Props | Internal state | Data dependencies | Renders |
| --- | --- | --- | --- | --- |
| C-1 AppShell | `children` | — | — | Sidebar (`activeItem`), TopBar (`title`, `accountName`), content area (FR-1) |
| C-2 VolumeReviewPage | — | — | `useInitialPageData` | Always C-3. Then C-4, omitted on a page error, and C-5 containing C-6 (FR-2). On a page error the stat values are unknown and C-6 passes the page's `retry` to C-8, which shows the single RetryState (FR-48). |
| C-3 FleetStatistics | — | — | `useGetStatisticsQuery` | StatisticsCards → two StatCards; `null` while loading or on error (FR-3, FR-46) |
| C-4 FleetUtilizationCharts | — | `range`, initially `'3h'` (D4-9) | `useGetFleetHistoryQuery(range)`, statistics for `totalVolumes` | FleetChartsContent: title, caption "`volumesWithData` of `totalVolumes` volumes with utilization data", RangeSelector, Utilization (%) and Usage (GiB) ChartPanels side by side; Skeleton while loading, RetryState on error (FR-28–32, FR-46) |
| C-5 VolumesSection | `children` | — | — | Tab strip with the active "Volume Review" tab |
| C-6 VolumeReviewPanel | — | — | UI slice (filter, selected ID), `useInitialPageData`, `useVolumeList`, statistics, `useReviewSaveStatus` | C-7; C-8 with `emptyMessage` chosen from `totalVolumes === 0` (FR-47); C-9 when a volume is selected. Ignores open and close requests while saving (FR-44). |
| C-7 VolumesToolbar | `filter`, `statistics: FleetStatistics`, `onFilterChange` | — | — | VolumeFilterSelect with options from `totalVolumes` and `eligibilityCounts` (FR-7); decorative Filters button |
| C-8 VolumesTable | `list: LoadState<VolumeListView>`, `emptyMessage`, `onOpenVolume(id)` | Virtualizer and scroll container (D3-8) | — | Sticky header (FR-14); Skeleton rows while loading; RetryState on error; empty message; VolumeRows; `loadMore` near the end (FR-16); TableLoadMore; footer notice (FR-15); TableResultCount (FR-10) |
| C-9 VolumeDetailsDrawer | `volumeId`, `onClose()` | — | `useGetVolumeQuery(volumeId)`, `useReviewSubmission(volumeId)` | ModalDrawer with `dismissDisabled = isSaving` (FR-25, FR-44); DrawerHeader; Skeleton or RetryState for details (FR-46); VolumeDetailsContent; C-10 keyed by `volumeId`; SavedReview when reviewed, otherwise C-11 in DrawerFooter (FR-27); focus per D3-13 |
| C-10 VolumeUtilizationCharts | `volumeId` | `range`, initially `'3h'` | `useGetVolumeHistoryQuery({ id, range })` | VolumeChartsContent: RangeSelector, Utilization (%) and Usage (GiB) ChartPanels stacked; Skeleton or RetryState (FR-33–36) |
| C-11 ReviewForm | `volumeId`, `isSaving`, `error: ClientError \| null`, `onSubmit(note)` | `submitAttempted` (shows the blank-note message only after a submit attempt) | `useVolumeDraft(volumeId)`, `validateNote` | ReviewFormContent: ReviewNoteInput, the submission error with Retry (FR-45), SaveReviewButton, the FR-65 notice |
| C-12 SavedReview | `reviewNote`, `reviewedBy`, `reviewedAt`, `headingRef` | — | — | Focusable heading, read-only note, ReviewRecord: Type Review, By, Start Time UTC (FR-24) |

```ts
interface AppShellProps { children: ReactNode; }
interface SidebarProps { activeItem: string; }
interface TopBarProps { title: string; accountName: string; }
interface VolumesSectionProps { children: ReactNode; }

interface StatisticsCardsProps { statistics: FleetStatistics | null; }   // null: unknown
interface IconProps { children: ReactNode; size?: number; strokeWidth?: number; }  // decorative; the named icons in src/ui/icons take the last two
interface StatCardProps { title: string; description?: string; value: number | null; icon?: ReactNode; iconTone?: 'accent' | 'warning'; }  // icon: decorative

interface FleetChartsContentProps {
  history: LoadState<FleetUtilizationHistory>;
  totalVolumes: number | null;
  range: TimeRange;
  onRangeChange(range: TimeRange): void;
}

interface VolumesToolbarProps {
  filter: VolumeFilter;
  statistics: FleetStatistics;
  onFilterChange(filter: VolumeFilter): void;
}
interface VolumeFilterOption { value: VolumeFilter; label: string; count: number; }
interface VolumeFilterSelectProps {
  value: VolumeFilter;
  options: VolumeFilterOption[];
  onChange(filter: VolumeFilter): void;
}

interface VolumesTableProps {
  list: LoadState<VolumeListView>;
  emptyMessage: string;
  onOpenVolume(id: VolumeId): void;
}
interface VolumeRowProps { volume: VolumeItem; onOpenVolume(id: VolumeId): void; }
interface VolumeCellProps { id: VolumeId; name: string | null; onOpenVolume(id: VolumeId): void; } // link-button; null name: "No Name tag"
interface EligibilityBadgeProps { eligibility: Eligibility; }            // text and color (NFR-11)
interface AutoScaleStatusProps { status: AutoScaleStatus; }               // text and info icon (FR-56)
interface ReviewStatusProps { reviewed: boolean; }
interface InstanceChipProps { instanceId: string | null; }
interface TableResultCountProps { loadedCount: number; totalMatching: number; }
interface TableLoadMoreProps { state: NextPageState; onRetry(): void; }

interface VolumeDetailsDrawerProps { volumeId: VolumeId; onClose(): void; }
interface VolumeDetailsContentProps { volume: VolumeInfo; }  // details, notes, tags sections
interface VolumeDetailsSectionProps { volume: VolumeInfo; }  // FR-22 label/value rows
interface DrawerSectionProps { title: string; count?: number; children: ReactNode; }
interface DrawerHeaderProps { title: string; isCloseDisabled: boolean; onClose(): void; }
interface DrawerFooterProps { children: ReactNode; }

interface VolumeUtilizationChartsProps { volumeId: VolumeId; }
interface VolumeChartsContentProps {
  history: LoadState<UtilizationSample[]>;
  range: TimeRange;
  onRangeChange(range: TimeRange): void;
}

interface ReviewFormProps {
  volumeId: VolumeId;
  isSaving: boolean;
  error: ClientError | null;
  onSubmit(note: string): void;
}
interface ReviewFormContentProps {
  draft: string;
  validationMessage: string | null;
  isSaving: boolean;
  error: ClientError | null;
  onDraftChange(note: string): void;
  onSubmit(): void;               // also used by Retry
}
interface ReviewNoteInputProps {
  value: string;
  maxLength: number;              // NOTE_MAX_LENGTH
  disabled: boolean;              // while saving
  error: string | null;           // client validation or INVALID_NOTE message
  onChange(value: string): void;
}
interface SaveReviewButtonProps { isSaving: boolean; disabled: boolean; onClick(): void; }

interface SavedReviewProps {
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: ISODateTime;
  headingRef: Ref<HTMLHeadingElement>;   // focus target after save (D3-13)
}
interface ReviewRecordProps { reviewedBy: string; reviewedAt: ISODateTime; }  // Type is always "Review"
```

Responsibilities:

- [x] **Save lock (FR-44):** while `isSaving`:
  - C-9 disables close and Escape;
  - C-6 ignores `onOpenVolume` and close;
  - C-11 disables the note input and Save review, and Save review shows its loading indicator;
  - `submit` ignores repeat calls.
  - The filter, scrolling and charts keep working.
- [x] **On success:** the drawer stays open on SavedReview, focus moves to its heading and a live region announces the save (D3-12, D3-13).
- [x] **On failure:** the draft, the unreviewed status and the error are kept, and the controls are re-enabled; Retry calls `onSubmit` again (FR-45).
- [x] **Client validation (C-11):** C-11 checks `validateNote` before calling `onSubmit` and shows the message beside the input (FR-40). The server re-validates every request (FR-38).
- [x] **Eligibility notes and tags:** both render through KeyValueList. A `VolumeTag` maps directly; an `EligibilityNote` maps `title` → `key` and `detail` → `value`, with an `id` built from both because a title may repeat. The tags section shows the tag count (FR-23).
- [x] **Chart data:** C-4 and C-10 map their samples to `ChartPoint`: fleet `averageUtilizationPct` / `totalUsedGiB`, volume `utilizationPct` / `usedGiB`.

## 11. Shared UI contracts (IF-17, C-13)

```ts
interface ChartPoint { at: ISODateTime; value: number; }

interface ChartPanelProps {
  title: string;
  unit: string;          // '%' or 'GiB'; axis and tooltip formatting
  range: TimeRange;
  points: ChartPoint[];  // empty: "No Results"
}
interface LineChartProps { points: ChartPoint[]; unit: string; range: TimeRange; }
interface RangeSelectorProps { label: string; value: TimeRange; onChange(range: TimeRange): void; } // labelled (NFR-8)
interface RetryStateProps { title?: string; message: string; onRetry(): void; }
interface EmptyStateProps { message: string; }
interface SkeletonProps { width?: string | number; height?: string | number; }
interface ModalDrawerProps {
  open: boolean;
  title: string;
  dismissDisabled: boolean;  // blocks close button, Escape and outside clicks (FR-25)
  children: ReactNode;
  onClose(): void;
}
interface LabelValueProps { label: string; value: ReactNode; }
interface KeyValueItem { key: string; value: string; id?: string; }  // id: stable identity, default key
interface KeyValueListProps { items: KeyValueItem[]; }
```

- [x] ChartPanel renders LineChart, or "No Results" when `points` is empty (FR-32, FR-35). It provides a text alternative derived from the title, the latest value with its unit and the selected range. An empty panel's alternative states "No Results" for that range (NFR-10).
- [x] ModalDrawer traps focus while open and returns focus as C-9 directs (NFR-9).

## 12. Shared validation and formatting (IF-18, C-20)

```ts
const NOTE_MAX_LENGTH = 500;

interface SharedUtilities {
  validateNote(note: unknown):
    | { valid: true; note: string }        // trimmed
    | { valid: false; message: string };
  formatDate(value: ISODateTime | null): string;      // UTC calendar date, e.g. 11 Feb 2026
  formatDateTime(value: ISODateTime | null): string;  // UTC date and time, for review Start Time
  formatSize(value: number | null): string;           // thousands separators; GiB unit rendered muted
  formatPercent(value: number | null): string;
  formatNumber(value: number | null): string;         // thousands separators
}
// null → "N/A" (FR-53)
```

- [x] The server (C-18) and the client (C-11) use the same `validateNote`. Only the server's result is authoritative (D3-3).

## 13. Decisions

A checked box means that the statement was confirmed in the final code (2026-12-24); an unchecked box is partly met, as noted; "–" means withdrawn or out of scope. This also applies to the lists above.

| ID | Decision | Traces to | Implemented |
| --- | --- | --- | --- |
| D5-1 | JSON over HTTP with REST resources IF-4 to IF-9; typed contracts shared through C-20 | FR-49, NFR-14, D3-2 | [x] |
| D5-2 | `dataset` and `scenario` travel as query parameters. C-15 reads them once from the page URL, C-14 attaches them to every data request, and Express middleware validates them. Defaults are `default` and `normal`. | FR-51–52, D3-4, A3-3 | [x] |
| D5-3 | Cursor-based pagination:<br>- The first request omits `cursor`; responses carry `items`, `totalMatching` and `nextCursor`, null when no more results exist. `limit` is kept.<br>- The cursor is opaque. The server validates it against format, dataset, filter and position and rejects it with 400 `INVALID_REQUEST`.<br>- Filtering happens before pagination, in fixture order.<br>- The cursor is the infinite query's page parameter, not part of its cache identity. A filter change restarts that filter's list.<br>- Infinite scrolling, with no pagination controls. | Q2-1, FR-8–9, FR-16–20, D3-7 | [x] |
| D5-4 | Time ranges are inclusive at both ends, anchored at `referenceTime` | FR-30, FR-34, D4-5 | [x] |
| D5-5 | A save returns `{ volume, needsReview }`, applied in place by IF-13 with nothing invalidated or refetched | FR-5, FR-43, D3-11 | [x] |
| D5-6 | One `ApiError` contract. Statuses: 400 `INVALID_REQUEST` / `INVALID_NOTE`, 404 `NOT_FOUND`, 409 `ALREADY_REVIEWED`, 500 `SERVER_ERROR`. Reads and saves return 200. | FR-39–40 | [x] |
| D5-7 | C-14 normalizes every failure into `ClientError`: `NETWORK_ERROR`, `TIMEOUT_ERROR`, `INVALID_RESPONSE`, or the server's code and message. Components never handle transport errors. | FR-40, FR-46, NFR-14 | [x] |
| D5-8 | Targeted scenarios (`error-` and `delay-` per target) plus `empty`. Only the targeted requests are affected. Failures happen before any domain call. Incremental-load failures are shown in Scale Mode. | FR-46–48, FR-52, A3-3 | [x] |
| D5-9 | Withdrawn: the dataset reset and the bootstrap gate were removed after Version 1 (FU-4). | – | – |
| D5-10 | C-9 owns the review mutation and passes `isSaving`, `error` and `onSubmit` to C-11. The pending status reaches C-6 through the shared RTK Query mutation key, not the UI slice. The FR-44 lock is applied as in IF-16. | FR-44–45, D3-6, D3-10 | [x] |
| D5-11 | There is a single page-level Retry, provided by `useInitialPageData` and shown in the table (NFR-12 fix; originally in C-2). It refetches the initial list page, statistics and fleet history in parallel. Later requests keep their own states and retries. | FR-46, FR-48, D3-14 | [x] |
| D5-12 | Count sources: FR-7 options from `FleetStatistics`; FR-10 from `totalMatching`; FR-28 from `volumesWithData` and `FleetStatistics.totalVolumes` | FR-7, FR-10, FR-28, D4-8 | [x] |
| D5-13 | ChartPanel provides a text alternative from its latest value, unit and range, or a "No Results" alternative when empty | NFR-10, D3-9 | [x] |
| D5-14 | Containers use the IF-15 hooks; presentational components receive typed props and callbacks only; domain types come from C-20 | D3-1, D4-1 | [x] |

## 14. Trade-offs and rejected alternatives

| Choice | Rejected alternative | Trade-off |
| --- | --- | --- |
| Query parameters for context (D5-2) | Custom headers; path prefix | Transparent and easy to demonstrate; the parameters appear on every URL |
| Cursor pagination (D5-3) | Offset and limit | The server owns position and validates it against dataset and filter; the client cannot jump to an arbitrary position, which the product does not need |
| Keyset cursor content (A5-6) | Numeric position in the filtered list | Stays valid across a restart, and cannot point past the end; needs a lookup of `afterId` |
| Invalid cursor as an ordinary load error (A5-7) | Automatic restart from the first page | Keeps a contract defect visible and keeps the loaded rows; Retry does not self-heal |
| Targeted scenarios (D5-8) | Generic `error` / `delay` for all requests | Every error and loading state can be reached independently; more scenario values to document |
| Mutation owned by C-9 and shared by key (D5-10) | Mutation in C-11; a saving flag in the UI slice | One source for the lock across drawer and table, with no duplicated state; C-11 becomes thinner |
| Central error normalization (D5-7) | Handling raw transport errors in each component | One typed error model; C-14 must check response shapes |
| 400 for `INVALID_NOTE` and invalid cursors (D5-6) | 422; a dedicated cursor error code | One status and code family for client input errors; the message identifies the cursor case |

## 15. Assumptions

- A5-1: The page's initial fleet history request uses `range=3h`, so the `fleet-history` target covers fleet history at `range=24h`. A range change can then fail on its own while the page loads normally.
- A5-2: The delay duration and the client timeout are implementation defaults, and the timeout is longer than the delay, so `delay-` scenarios never produce `TIMEOUT_ERROR`.
- A5-3: Under `empty`, per-volume requests return 404 `NOT_FOUND`, because no volume exists.
- A5-4: A review request checks the volume ID first (404), then the review status (409), then the note (400).
- A5-5: The page URL uses the same names and values as the API (`dataset`, `scenario`).
- A5-6: the cursor encodes a format version, the dataset, the filter and the last returned volume ID (keyset), not a numeric position.
- A5-7: a next-page request rejected for an invalid cursor is shown as an ordinary incremental-load error (FR-20). The loaded rows are kept, Retry resends the same cursor, and the list is not restarted automatically.
