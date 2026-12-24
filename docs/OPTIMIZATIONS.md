# Volume Review – Optimizations

Builds on REQUIREMENTS.md (FR-1–FR-66, NFR-1–NFR-19), ARCHITECTURE.md (C-1–C-21, D3-1–D3-17), DATA_MODEL.md (D4-1–D4-10) and INTERFACES.md (IF-1–IF-18, D5-1–D5-14). Endpoint, scenario and hook names are those of IF-3, IF-12 and IF-15.

## 1. Scope

- The same mechanisms serve Default Mode (12 volumes) and Scale Mode (5,000 volumes) (FR-51, D3-7).
- Goals: bounded DOM and memory, minimal network traffic, responsiveness in Scale Mode (NFR-1–3), and no stale or contradictory data (NFR-4–5).
- Complexity is added only where measurement justifies it. The server stays authoritative (D3-3). There are no AWS operations (NFR-6) and no new product scope.

## 2. Chosen optimizations

A checked box means that the statement was confirmed in the final code (2026-12-24); an unchecked box is partly met, as noted; "–" means withdrawn or out of scope.

### 2.1 Incremental loading (High)

**Problem and relevance:** loading all 5,000 rows contradicts NFR-3 and makes the initial load slower (NFR-1). Pagination is cursor-based (D5-3, IF-4, IF-12).

- [x] `limit` is the C-14 constant 50. Default Mode's first page holds all 12 volumes, so it never requests a second page (D3-7, FR-16).
- [x] The next page is requested when 50 or fewer loaded rows remain below the visible viewport (measured from the viewport, not the overscan boundary). The request uses the last page's `nextCursor`, and `hasMore` is derived from that cursor (IF-15). Loading stops when `nextCursor` is null (FR-16).
- [x] At most one next-page request is in flight per list, and the same cursor is never requested twice concurrently (FR-18). A failed page is not retried automatically; `retryMore` resends the same cursor (FR-20, A5-7).
- [x] Rows are appended in order without duplicates (FR-18). Existing rows and the scroll position are kept while a page loads, fails or is retried (FR-19, FR-20). There are no pagination controls and no eager fetch-all (NFR-3).

**Trade-off:** because the threshold equals the page size, Scale Mode's first load usually issues a second request immediately. This is accepted as the initial tuning and is measured (section 3).

### 2.2 List restart on a filter change (High)

**Problem and relevance:** FR-17 requires a fresh first page on every filter change, including a quick return to a previous filter. Zero retention alone does not guarantee this, because removal of an unused entry is deferred by a timer.

- [x] On `setFilter` (IF-14), C-14 aborts the active list requests (section 2.6). It then explicitly resets the stored pages of the filter being switched to and requests that filter's first page without a cursor (IF-12, FR-17).
- [x] The cache identity stays the filter only (IF-12). Dataset and scenario are attached by the base query (IF-1, D5-2).
- [x] The implementation ensures that the reset completes before the new first-page request starts. It does not rely on retention.
- [x] The scroll position resets to the top of the table on every filter change.

**Trade-off:** returning to a filter always costs a request, in exchange for predictable results and less retained memory.

### 2.3 Virtualization (High)

**Problem and relevance:** NFR-2 bounds the number of rendered rows. FR-13 requires rows of at least the minimum height that grow with their content. The mechanism is TanStack Virtual, keyed by volume ID (D3-8).

- [x] Vertical virtualization with an overscan of 10 rows on each side (Q2-4).
- [x] Dynamic row heights: the size estimate is 58 px, the minimum row height (REQUIREMENTS.md section 3.3). Each mounted row is measured with `measureElement`, so rows grow with wrapped content and are never truncated (FR-13, Q2-5).
- [x] When rows above the viewport are measured or re-measured, the visible rows do not shift (FR-12, FR-19).
- [x] The column header stays outside the virtualized body (FR-14). The table and its scroll container stay mounted while the drawer is open and after a save (D3-8, FR-12).
- [x] A custom `rangeExtractor` keeps the row that holds focus mounted when it is outside the overscan. Keyboard access, visible focus and focus return then work for rows rendered on demand (NFR-7, D3-13).

**Trade-off:** measurement costs some layout work per mounted row, in exchange for FR-13 compliance. Overscan mounts up to 20 extra rows in exchange for fewer visible gaps (NFR-2).

### 2.4 Cache retention and fetch policy (Medium)

**Problem and relevance:** reopening a volume should not refetch it (NFR-1). Retained memory should stay bounded. RTK Query is the only client cache of server data (D3-5).

`keepUnusedDataFor` is counted from the moment an entry loses its last subscriber. It is not a freshness TTL.

| Endpoint (IF-12) | Seconds | Note |
| --- | ---: | --- |
| `listVolumes` | 0 | Restart is explicit (section 2.2) |
| `getStatistics` | 300 | Low impact: subscribed for the life of the page |
| `getFleetHistory` | 300 | Low impact: benefits only the range not currently shown |
| `getVolume` | 600 | Faster reopening |
| `getVolumeHistory` | 600 | Faster reopening per (ID, range) |

- [x] No polling and no automatic refetch on window focus or reconnect. Real-time updates are out of scope (REQUIREMENTS.md section 4).
- [x] Retained details and history are reused for identical arguments. Missing entries are fetched, and every failed request offers an explicit Retry (FR-46). The initial Retry follows D5-11.
- [x] Loaded list pages are kept during normal scrolling and are not evicted to cap the cache. A dataset switch is a new application start with an empty cache (IF-1, D3-4).
- [x] Refetch cost after a save: none, because affected entries are updated in place (D3-11, IF-13).

### 2.5 Review reconciliation against stale reads (High)

**Problem and relevance:** pessimistic saving (D3-10) and the targeted update (D3-11, IF-13) cover entries that are cached when the save succeeds. They do not cover a read that started before the save and arrives after it under the same cache identity. One example is a new filter's first page, requested during the save (FR-44 keeps the filter usable), that contains the saved volume. Such a response could overwrite the confirmed review fields or `needsReview` (FR-43, NFR-4, NFR-5). Cache identities alone cannot prevent this.

- [x] C-14 keeps reconciliation metadata. It is not an independent store of server data, so D3-5 holds. The metadata has three parts:
  - a shared integer `reviewVersion`;
  - a Map from `VolumeId` to the confirmed review fields (`reviewed`, `reviewNote`, `reviewedBy`, `reviewedAt`), each with the version at which it was saved;
  - the latest confirmed `needsReview`, with its version.
- [x] The metadata is cleared with every new store, that is, on a dataset switch (IF-1, FR-66).
- [x] Every read through `listVolumes` (each page), `getVolume` and `getStatistics` captures the current `reviewVersion` when it starts.
- [x] On a fulfilled `saveReview`, C-14 does the following synchronously, in this order:
  1. Increment `reviewVersion`.
  2. Record the volume's confirmed review fields and `result.needsReview` at the new version, using the submitted ID (D3-10).
  3. Apply the IF-13 batch.

  The draft is then cleared per IF-15.
- [x] A read response is merged before it is written to the cache, so no frame shows stale review data:
  - for each volume in the response, if the Map holds a review with a version newer than the captured version, the saved review fields are kept;
  - otherwise the response is used;
  - non-review fields always come from the response.
- [x] The same rule applies to `getVolume`. For `getStatistics`, a newer confirmed `needsReview` is kept, while `totalVolumes` and `eligibilityCounts` come from the response.
- [x] The HTTP contracts (IF-4 to IF-9) do not change. The IF-13 updater contract does not change; recording the metadata is internal to C-14.

**Trade-off:** a small amount of C-14 metadata and a merge step on every read, in exchange for guaranteed consistency between the table, drawer and stat cards without refetching.

### 2.6 Cancellation of obsolete reads (Low)

**Problem and relevance:** responses to a superseded filter waste bandwidth and server work. Correctness is already guaranteed by D3-15 and section 2.5, so cancellation is an optimization only.

- [x] On a filter change, C-14 explicitly calls RTK Query's `abort()` on the active list requests (section 2.2). Generated hooks do not abort in-flight requests by themselves. The pending `saveReview` mutation is never aborted (FR-44).
- [x] An intentional cancellation is never shown as an error and does not change any `LoadState` or `NextPageState` (IF-15).

### 2.7 React rendering (Medium)

**Problem and relevance:** typing a note and saving a review must not rerender the table or the fleet charts (NFR-1).

- [ ] Subscriptions are granular. C-6, C-7, C-3, C-4 and C-9 select only the UI-slice fields and query results they render. A draft change (`setDraft`, IF-14) rerenders only C-11 (FR-26). **Partly met:** typing rerenders no table row, but C-2, C-4 and C-6 read whole query results, so the new Needs review count after a save also rerenders them. The targets in section 3 are met.
- [x] Values are derived, not duplicated (D4-10). Pages are flattened into `rows`, and chart points are mapped to `ChartPoint` once per response (IF-15, IF-17).
- [x] Cache patches keep the references of unchanged items, pages and entries (IF-13). A save does not remount the table or reset its scroll (FR-12).
- [ ] Proposal, not carried out as written: memoization is selective. `React.memo`, `useMemo` and `useCallback` are added only where React Profiler shows meaningful work saved, not on every `VolumeRow` by default. **Outcome:** there is no `React.memo`. `useMemo` and `useCallback` are used for derived arrays and stable callbacks, without a recorded React Profiler session; the targets in section 3 are met without more.

### 2.8 Server (Low)

- [x] Map lookup by ID for IF-7 to IF-9 (D4-4). The server filters before paginating, in fixture order (FR-8–9, IF-11).
- [x] Counts are computed from the store (D4-3). Fleet history is aggregated in a single pass with per-timestamp accumulators, and missing samples are excluded from the mean (FR-29). Only the requested range's samples are returned (FR-30, FR-34). `referenceTime` follows D4-5.
- [x] No sorting beyond fixture order. No server cache, database, normalization layer or Web Worker unless measurement shows a need.
- [x] Scenario delay and client timeout follow A5-2: implementation defaults, with the timeout longer than the delay.

## 3. Performance targets and measurement

These are the approved targets (NFR-1, Q2-10); the measured results are in VERIFICATION.md, section 2. Conditions: local production build, `dataset=scale`, `scenario=normal`. The report records the browser, viewport, hardware and method, with repeated runs and p95 where practical. Numerical tuning (page size, threshold, overscan) changes only on evidence.

| Metric | Target | Met |
| --- | --- | --- |
| Initial page ready | < 1 s | [x] |
| Filter results ready | < 300 ms | [x] |
| Drawer details ready | < 300 ms | [x] |
| Scrolling | About 60 FPS | [x] |
| Mounted rows | Visible rows + overscan + the focused row (section 2.3) | [x] |
| Duplicate concurrent requests | 0 | [x] |
| Stale responses displayed | 0 | [x] |
| Requests caused by a save, beyond the save itself | 0 | [x] |
| Table row rerenders while typing a note | 0 | [x] |

- [x] Record the effect of the prefetch threshold: the number and timing of requests during Scale Mode's initial load and during steady scrolling (section 2.1). **Result** (2026-12-24, final implementation, one scripted run): the first list request was sent 85 ms after navigation started and the second at 161 ms. Scrolling about 100 rows in about 2 seconds sent 2 more, about 0.8 s apart.

## 4. Acceptance checks

The tools are Chrome DevTools, React Profiler and automated behavior checks (NFR-17). A checked item is covered by automated tests, by VERIFICATION.md section 2, or by the scripted browser check in VERIFICATION.md section 3.4.

- [x] Initial Scale Mode load (FR-16, NFR-1, NFR-3)
- [x] Incremental scrolling without duplicates (FR-18)
- [x] Rapid filter, drawer and range changes show only current data (FR-17, FR-36, NFR-4)
- [x] Cache reuse when reopening a volume (section 2.4)
- [x] Review consistency with no unrelated refetch (FR-5, FR-43, D3-11)
- [x] Scroll stability after a save and after an append (FR-12, FR-19)
- [x] An incremental failure keeps the loaded rows and retries the same cursor (FR-20, A5-7)
- [x] Dataset isolation (FR-66)
- [ ] Keyboard navigation and focus across virtual rows (NFR-7, NFR-9). **Partly met:** the focused row stays mounted and usable, but after scrolling far from it, Shift+Tab does not go to the previous volume (REQUIREMENTS.md, section 2.1)
- [x] Draft typing does not rerender the table (section 2.7)
- [x] A read started before a save does not override the save (section 2.5)

## 5. Decisions

| ID | Decision | Traces to | Implemented |
| --- | --- | --- | --- |
| D6-1 | `limit` = 50; the next page is requested when 50 or fewer loaded rows remain below the viewport; one request in flight; no automatic retry | Q2-2, FR-16, FR-18, FR-20, D3-7, IF-12 | [x] |
| D6-2 | Filter change: abort, explicitly reset the target filter's pages, then request its first page; identity stays filter only | FR-17, IF-12, IF-14 | [x] |
| D6-3 | Overscan 10 per side; dynamic row heights estimated at 58 px and measured with `measureElement` | Q2-4, Q2-5, FR-13–14, NFR-2, D3-8 | [x] |
| D6-4 | `rangeExtractor` keeps the focused row mounted | NFR-7, NFR-9, D3-13 | [x] |
| D6-5 | Retention per section 2.4; no polling or refetch on focus or reconnect; no page eviction | NFR-1, D3-5, IF-12 | [x] |
| D6-6 | Review reconciliation in C-14 with `reviewVersion` and the per-volume saved-review Map, merged before a response is written to the cache | FR-43, NFR-4–5, D3-10–11, IF-13 | [x] |
| D6-7 | Explicit `abort()` of list requests on a filter change; cancellation never shown as an error | NFR-4, IF-15 | [x] |
| D6-8 | Granular subscriptions, derived values, reference preservation; memoization only where profiling justifies it (proposal) | FR-12, FR-26, NFR-1, D4-10 | [ ] |
| D6-9 | Server: Map lookup, filter then paginate, single-pass aggregation, no extra infrastructure | FR-8–9, FR-29, NFR-15, D4-3–4, IF-11 | [x] |
| D6-10 | Proposed performance targets and measurement method per section 3 | Q2-10, NFR-1–2 | [x] |

## 6. Trade-offs and rejected or deferred alternatives

| Choice | Rejected or deferred alternative | Trade-off |
| --- | --- | --- |
| Dynamic heights with measurement (D6-3) | One uniform row height (rejected: contradicts FR-13) | Layout work per row; content never truncated |
| Prefetch threshold of 50 rows (D6-1) | A smaller threshold (deferred to measurement) | Next page ready earlier; usually an immediate second request |
| Overscan of 10 (D6-3) | Smaller overscan | Fewer visible gaps; more mounted rows |
| Explicit list restart (D6-2) | Relying on 0 s retention (rejected: not reliable for a quick return); a generation counter in the query argument (rejected: changes IF-12) | Predictable fresh first page; a request on every revisit |
| Version-based reconciliation (D6-6) | Monotonic "reviewed never reverts" rule (rejected by the developer in favor of explicit versions) | General and explicit; small metadata and a merge step |
| Cancellation as an optimization (D6-7) | Cancellation as the correctness guarantee (rejected) | Less wasted work; correctness stays with D3-15 and D6-6 |
| 10-minute retention of details and history (D6-5) | Shorter retention | Faster reopening; more retained memory |
| Selective memoization (D6-8) | Blanket `React.memo` and callbacks (rejected without evidence) | Less complexity; relies on profiling |
| No polling or focus/reconnect refetch (D6-5) | Background refreshing (rejected: single analyst, no real-time scope) | Fewer requests; data only as fresh as the last request |
| No server cache, database or Web Worker (D6-9) | Added infrastructure (deferred unless measured) | Simple; views are recomputed per request (D4-3) |
| Kept list pages (D6-5) | Evicting pages to cap memory (rejected) | Stable scroll; up to 5,000 small rows retained |

## 7. Assumptions

- A6-1: The targets in section 3 apply to a local production build in Scale Mode with the `normal` scenario. They are not production service-level objectives.
- A6-2: Retaining every loaded `VolumeItem` of the 5,000-row dataset fits comfortably in browser memory, so no page eviction is needed.
- A6-3: Reconciliation covers saves made by this client only. Saves from other tabs or users are out of scope (A3-2; concurrent reviewers out of scope).
- A6-4: Within one application start, no volume returns to unreviewed: there is no edit or delete of reviews (FR-24). Saved-review entries therefore never become obsolete within a store.
