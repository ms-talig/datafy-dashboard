# Volume Review – Architecture

Builds on REQUIREMENTS.md (FR-1–FR-66, NFR-1–NFR-19).

## 1. System type

A single-screen client application, its communication
with an API server, and its data management.

## 2. Components and responsibilities

### 2.1 Client – view

| ID | Component | Responsibility | Requirements |
| --- | --- | --- | --- |
| C-1 | AppShell (Sidebar, TopBar) | Static shell; decorative navigation | FR-1 |
| C-2 | VolumeReviewPage | Composes the screen; derives the page-level state (D3-14) | FR-2, FR-46–48 |
| C-3 | FleetStatistics | "Total volumes" and "Needs review" cards | FR-3–5 |
| C-4 | FleetUtilizationCharts | Fleet range selector, Utilization and Usage panels, data-coverage count | FR-28–32 |
| C-5 | VolumesSection | Tab strip with the single active "Volume Review" tab | FR-2 |
| C-6 | VolumeReviewPanel | Container: connects filter, table, result line and incremental loading to data | FR-7–10, FR-16–20 |
| C-7 | VolumesToolbar | Volume view filter with per-option counts; decorative Filters button | FR-7 |
| C-8 | VolumesTable | Sticky header, virtualized rows (VolumeRow and its cells), footer notice, result line below the table | FR-6, FR-10–15, NFR-2 |
| C-9 | VolumeDetailsDrawer | Modal drawer for the selected volume: details, notes, tags, review area; dismissal and focus rules | FR-21–27, FR-65, NFR-9 |
| C-10 | VolumeUtilizationCharts | Drawer range selector and per-volume panels | FR-33–36 |
| C-11 | ReviewForm | Note input bound to the volume's draft, counter, Save review, save lock and errors | FR-37–40, FR-44–45 |
| C-12 | SavedReview | Read-only saved note and review record (Type, By, Start Time); focus target after save | FR-24, FR-43 |

Presentational parts receive typed data and callbacks through props
only. Containers (C-2, C-3, C-4, C-6, C-9, C-10, C-11) access data
through feature hooks; a hook is created only when it adds logic
beyond a single API hook.

### 2.2 Client – infrastructure

| ID | Component | Responsibility | Requirements |
| --- | --- | --- | --- |
| C-13 | Shared UI library | Domain-independent primitives (layout, controls, data display, overlays, feedback, ChartPanel/LineChart); wraps accessible primitives; styled with design tokens | NFR-8, NFR-10–13 |
| C-14 | API layer | RTK Query endpoints, cache, tags and DTO-to-domain mappers; the only client code that knows the transport | NFR-5, NFR-14 |
| C-15 | Bootstrap and demo configuration | Reads the URL query parameters once at start-up and supplies the dataset and scenario to C-14 | FR-51–52 |
| C-16 | UI slice | Client-only UI state (D3-6) | FR-17, FR-26 |

### 2.3 API server

| ID | Component | Responsibility | Requirements |
| --- | --- | --- | --- |
| C-17 | HTTP handlers | Parse requests, apply the scenario (empty, error, delay), call C-18, shape responses | FR-49, FR-52 |
| C-18 | Domain services | Authoritative filtering, pagination, totals, per-filter counts, fleet aggregation, time-range selection, validation and review saving; independent of HTTP | FR-8–9, FR-29–30, FR-34, FR-38–42, NFR-15 |
| C-19 | Dataset stores | One in-memory store per dataset (Default, Scale), loaded from fixtures or the Scale dataset when the server starts | FR-50–52, FR-66 |

### 2.4 Shared and test

| ID | Component | Responsibility | Requirements |
| --- | --- | --- | --- |
| C-20 | Shared domain module | Domain types, pure validation and formatting functions; no dependency on client or server layers | FR-38, FR-53–55, NFR-15 |
| C-21 | Test API mocks | Request interception for automated client tests only; never used by the running application | NFR-17 |

### 2.5 Dependency rules

| Layer | May depend on |
| --- | --- |
| App bootstrap (C-15) | Pages, store, API layer, styles |
| Pages and containers | Feature hooks, presentational components, shared UI, shared domain |
| Presentational components | Shared UI, shared domain |
| Feature hooks | UI slice, API layer, shared domain |
| UI slice and store | API layer configuration, shared domain |
| API layer (C-14) | Shared domain |
| Shared UI (C-13) | Design tokens, generic utilities |
| Server handlers (C-17) | Domain services, shared domain |
| Domain services (C-18) | Dataset stores, shared domain |
| Shared domain (C-20) | Nothing application-specific |
| Test mocks (C-21) | Shared domain, test fixtures |

Client and server never import each other; they meet only through the
HTTP contract (INTERFACES.md) and C-20.

## 3. Data flow and client–server split

### 3.1 Split

- The server owns all authoritative data and business logic (C-18).
  Client validation is for user experience only; the server always
  validates independently (FR-38–40).
- The client owns presentation, UI state and its cache of server
  responses. It never filters, counts or aggregates loaded rows
  (FR-8, FR-31).

### 3.2 State ownership

| State | Owner |
| --- | --- |
| Volumes list pages, volume details, statistics and per-filter counts, fleet and volume history, request status and errors | API layer cache (C-14) |
| Selected filter, selected volume ID, drafts by volume ID | UI slice (C-16) |
| Drawer open, validation message, character count, page state | Derived |
| Fleet range, drawer range, dropdown and tooltip state | Component-local |
| Scroll position | Virtualizer and the mounted scroll container |
| Datasets and saved reviews | Server dataset stores (C-19) |

### 3.3 Main flows

- **Start-up:** C-15 reads the URL parameters, then the page requests
  the first list page, statistics and fleet history in parallel.
- **Filter change:** C-16 updates the filter; the list query switches
  to the cache entry for the new filter and starts from its first
  page (FR-17). Statistics and fleet charts are unaffected (FR-4,
  FR-31).
- **Scrolling:** nearing the end of loaded rows requests the next page
  of the current filter's list (FR-16, FR-18–20).
- **Open volume:** C-16 records the selected ID; details and history
  are fetched for that ID and range; the note starts
  empty, and an unsaved note of the previous volume is discarded (FR-26).
- **Save review:** see D3-10 to D3-13.

## 4. Diagrams

The diagrams describe the final implementation. Numbers 10 and 14 are intentionally not used.

**Layers**

![Architecture layers: browser client, local Node.js API and shared code](architecture-charts/1.%20Architecture%20%E2%80%94%20Layers.png)

**Data flow**

![Data flow from a user action through the API server and back to the view](architecture-charts/7.a%20Data%20Flow%20%E2%80%94%20Updated%20Architecture.png)

**All diagrams**

| Diagram | Shows |
| --- | --- |
| [1. Architecture layers](architecture-charts/1.%20Architecture%20%E2%80%94%20Layers.png) | Client, server and shared code, and how they connect |
| [2. React component tree](architecture-charts/2.%20View%20Layer%20%E2%80%94%20React%20Component%20Tree.png.png) | Page composition and the drawer |
| [3. Shared UI library](architecture-charts/3.%20Shared%20UI%20%E2%80%94%20Reusable%20Component%20Library.png) | Reusable components in `src/ui/` |
| [4. Feature to shared components](architecture-charts/4.%20Feature%20Components%20%E2%86%92%20Shared%20Components.png) | Which shared components each feature uses |
| [5. Technology stack](architecture-charts/5.%20Technology%20Stack%20%26%20Libraries.png) | Runtime and test libraries |
| [6. State ownership](architecture-charts/6.%20State%20Ownership%20Architecture%20Table.png) | Owner and lifetime of each kind of state |
| [7a. Data flow](architecture-charts/7.a%20Data%20Flow%20%E2%80%94%20Updated%20Architecture.png) | Request, response and save paths |
| [7b. State flows](architecture-charts/7.b.%20Scenarios%20and%20State%20Flows.png) | What changes after each user action |
| [8. Caching and invalidation](architecture-charts/08-caching-invalidation.pdf) | Cache keys, retention, and reconciliation after a save (PDF) |
| [9. Component responsibilities](architecture-charts/09-component-responsibilities.pdf) | Containers and custom hooks (PDF) |
| [11. Loading, errors and race conditions](architecture-charts/11-loading-errors-race-conditions.pdf) | Request states and stale responses (PDF) |
| [12. Styling and responsive design](architecture-charts/12.%20Styling%20%26%20Responsive%20Design.png) | Tokens, layout and viewport behavior |
| [13. Folder structure and dependency rules](architecture-charts/13-folder-structure-dependency-rules.pdf) | Repository layout and code boundaries (PDF) |
| [15. Extensibility](architecture-charts/15-extensibility-follow-up.pdf) | Possible extensions, not implemented (PDF) |

## 5. Decisions

A checked box means that the statement was confirmed in the final code (2026-12-24); an unchecked box is partly met, as noted; "–" means withdrawn or out of scope.

D3-1 is partly met. The layers exist, and client and server never import each other. Two rules of section 2.5 are not followed strictly: the API layer (C-14) imports the UI slice and store types, to restart the list and keep per-store metadata, and the shared UI (C-13) imports formatting functions and types from the shared domain.

| ID | Decision | Requirements | Implemented |
| --- | --- | --- | --- |
| D3-1 | Layered client with the components and dependency rules of section 2 | NFR-14–15 | [ ] |
| D3-2 | A Node.js API server (Express) with in-memory dataset stores serves all application data; request interception is used in automated tests only | FR-49–50, NFR-14 | [x] |
| D3-3 | All authoritative business logic runs in server domain services, separated from HTTP handlers and unit-testable; pure validation functions are shared with the client for UX only | FR-38–42, NFR-15 | [x] |
| D3-4 | Dataset (Default, Scale) and scenario (empty, error, delay) are independent settings, read from URL parameters at start-up and passed to the server through the API layer; reviews are stored per dataset; switching dataset resets the API cache | FR-51–52, FR-66 | [x] |
| D3-5 | The API layer cache is the only client store of server data; no separate normalization layer or entity slices | NFR-5 | [x] |
| D3-6 | The UI slice holds the filter, one selected volume ID and drafts by volume ID (in memory only); drawer open is derived from the selected ID | FR-17, FR-21, FR-26 | [x] |
| D3-7 | The volume list is an infinite query with one cache entry per filter; the next page is requested near the end of loaded rows; the same mechanism serves both datasets, and in Default Mode the first page holds every matching volume | FR-16–20, NFR-3 | [x] |
| D3-8 | Row rendering is virtualized with TanStack Virtual, keyed by volume ID; the table and its scroll container stay mounted while the drawer is open | FR-12, FR-19, NFR-2 | [x] |
| D3-9 | Charts use Recharts behind the shared ChartPanel and LineChart; the client charts only aggregated server data | FR-28–35, NFR-10 | [x] |
| D3-10 | Review saving is pessimistic. While saving, the interaction lock of FR-44 applies; completion is tied to the submitted volume ID | FR-44–45 | [x] |
| D3-11 | After a successful save, the affected cache entries (every cached list containing the volume, its details) are found by the volume's tag and updated in place from the response; statistics are updated from the authoritative Needs review count in the same response; all updates are applied together; nothing is invalidated or refetched; charts are unchanged | FR-5, FR-12, FR-43, NFR-5 | [x] |
| D3-12 | After a successful save, the drawer stays open on the saved review record and the volume's draft is removed; there is no edit or second-review path; the drawer has no Cancel button; an outside click closes it, except while saving (FU-2) | FR-24–26, FR-39, FR-44 | [x] |
| D3-13 | Focus: on open, into the drawer; after a successful save, to the saved review heading, with an announcement in a live region; on close, back to the triggering element if still mounted, otherwise to the table's focusable scroll container | NFR-7, NFR-9 | [x] |
| D3-14 | Page state is derived from the initial list, statistics and fleet-history queries: skeletons while loading; one error state with a shared Retry on failure; a page-level empty state when the dataset is empty; a table-only empty state for an empty filter result. Drawer and range changes have independent request states | FR-46–48 | [x] |
| D3-15 | Views render only data for their current query arguments; responses to superseded arguments stay in their own cache entries and are never shown | FR-36, NFR-4 | [x] |
| D3-16 | Styling: design tokens as CSS variables, CSS Modules per component, shared UI wrapping accessible primitives; layout adapts to laptop widths, the table scrolls horizontally when narrow | NFR-12–13 | [x] |
| D3-17 | Optional follow-ups (FR-58–64) reuse the existing volume queries and display components; none is designed now | FR-58–64 | – |

## 6. Trade-offs and rejected alternatives

| Choice | Rejected alternative | Trade-off |
| --- | --- | --- |
| Real API server, in-memory stores (D3-2) | In-browser mock with browser storage | Matches the brief's server requirement and keeps logic out of the client; data is lost on server restart and a second process must run |
| Redux Toolkit with RTK Query (D3-5, D3-6) | A standalone server-cache library plus React state | One store and devtools for UI and server state with built-in tags and infinite queries; more setup than needed for three UI fields |
| No normalization (D3-5) | Normalized entity store | Simpler, no synchronization layer; the same volume may sit in several cache entries, kept consistent by D3-11 |
| Targeted cache updates (D3-11) | Tag invalidation and refetch | No refetch, keeps loaded pages and scroll; needs the response to carry the authoritative count and careful multi-entry updates |
| Pessimistic save (D3-10) | Optimistic update with rollback | Never shows unconfirmed data; the analyst waits for the response |
| Drafts in the UI slice (D3-6) | Component state; browser storage | Kept through a failed save; discarded when the drawer closes or another volume opens (FU-3), and on refresh |
| Filter in the UI slice | URL state | Simpler; no shareable or refresh-persistent filter, which is not required |
| TanStack Virtual (D3-8) | Fixed-size list libraries; no virtualization | Headless and handles variable row heights; more wiring than a ready-made list |
| Recharts (D3-9) | Low-level drawing libraries; canvas charts | Declarative and responsive, enough for two small line charts; less control at high point counts, which aggregation avoids |
| Accessible primitives with CSS Modules (D3-16) | Full component kit; utility or CSS-in-JS styling | Accessible behavior without imposing a look; styles must be written to the specification |

## 7. Assumptions

- A3-1: Saved reviews survive a browser refresh because the server
  holds them; they do not need to survive a server restart.
- A3-2: The server runs locally next to the client for one analyst; no
  authentication or multi-user concurrency is handled.
- A3-3: Empty, error and delay scenarios are simulated by the server
  per request, from the scenario passed by the client.
