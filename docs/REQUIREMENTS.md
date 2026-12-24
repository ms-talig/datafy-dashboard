# Volume Review – Requirements

## 1. Problem summary

A Volume Review screen inside Fleet Manager for storage analysts. Analysts filter volumes by autoscaling eligibility, inspect a volume's details and utilization history, and record a one-time review note. A review records human attention only. It never changes eligibility, AutoScale status, volume details or anything in AWS.

A local server serves the data through an API and runs all authoritative business logic on in-memory data. The client is the user interface (see Scope).

## 2. Requirements

Core rows come first, then optional rows. The category index follows the table.

Status columns:

- **Planned:** an approved design document addresses the requirement.
- **Implemented:** the integrated implementation meets it in full.
- **Tested:** it is implemented in full, its relevant checks passed, and no Critical review finding against it is open. The checks can be automated tests, manual or browser checks, or both; a checked box does not mean that an automated test exists. VERIFICATION.md has the results and shows which manual checks were not repeated after later changes.

| ID | Requirement | Planned | Implemented | Tested | Source |
| --- | --- | --- | --- | --- | --- |
| FR-1 | The Fleet Manager shell is shown: sidebar, top bar with the page name, and an account chip. Navigation, the Filters button, unrelated header controls and the assessment date may be decorative. | [x] | [x] | [x] | Problem |
| FR-2 | The content area shows, in order: two stat cards, the fleet "Utilization over time" section, a tab strip with one active "Volume Review" tab, and the volumes table. | [x] | [x] | [x] | Problem |
| FR-3 | The "Total volumes" card shows the number of volumes in the account. The "Needs review" card shows the number of volumes without a saved review. | [x] | [x] | [x] | Problem |
| FR-4 | Both stat values come from the server and cover the whole fleet. They do not depend on the Volume view filter or the number of loaded rows. | [x] | [x] | [x] | Problem |
| FR-5 | After a successful review, "Needs review" decreases by one. "Total volumes" and the eligibility counts do not change. | [x] | [x] | [x] | Problem |
| FR-6 | Table columns: Volume (the Volume ID as a link-button, with the Name tag beneath it), Instance ID, Current Size, Utilization, Eligibility, AutoScale status (header text "AutoScale", as in the design specification), Review status. | [x] | [x] | [x] | Problem |
| FR-7 | The "Volume view" dropdown offers All Volumes, Supported, Pending Setup and Unsupported. It starts on All Volumes, which shows every eligibility category. Each option shows the count of all matching volumes in the fleet, whatever the number of loaded rows. | [x] | [x] | [x] | Problem |
| FR-8 | Eligibility filtering is done by the server over the whole dataset, before pagination. Each response contains only matching volumes and the total matching count. The client never filters only the rows it has loaded. | [x] | [x] | [x] | Problem |
| FR-9 | Fixture order is preserved in every response, including across incremental loads. | [x] | [x] | [x] | Problem |
| FR-10 | A result line below the table shows the loaded range out of all volumes matching the filter, for example "1 - 50 out of 1200 volumes". In Default Mode with All Volumes it reads "1 - 12 out of 12 volumes". | [x] | [x] | [x] | Problem |
| FR-11 | Activating a Volume ID, by pointer or keyboard, opens the details drawer for that volume. | [x] | [x] | [x] | Problem |
| FR-12 | Reviewed volumes stay visible in the table. Their Review status updates after a successful review without resetting the loaded rows or the scroll position. | [x] | [x] | [x] | Problem |
| FR-13 | Long values wrap without breaking the layout. Rows are at least the minimum height and grow with their content. | [x] | [x] | [x] | Problem |
| FR-14 | The column header stays visible while the table body scrolls. | [x] | [x] | [x] | Problem |
| FR-15 | The table footer states that reviews keep eligibility and AutoScale status unchanged and change nothing in AWS. | [x] | [x] | [x] | Problem |
| FR-16 | The table first loads a subset of the matching volumes. It requests more automatically as the user nears the end of the loaded rows, and stops once no more results exist. In Default Mode the first response already holds every matching volume, so no further request is made. | [x] | [x] | [x] | Developer |
| FR-17 | Changing the Volume view filter discards the loaded results and starts again from the first volumes matching the new filter. | [x] | [x] | [x] | Developer |
| FR-18 | Appending results never creates duplicate rows. The same page is never requested twice at the same time. | [x] | [x] | [x] | Developer |
| FR-19 | While more volumes load, the existing rows stay visible and an incremental loading indicator is shown. The scroll position stays stable when rows are appended. | [x] | [x] | [x] | Developer |
| FR-20 | A failed incremental load shows an error with Retry and keeps the rows already loaded. | [x] | [x] | [x] | Developer |
| FR-21 | The drawer is closed on initial load. It opens from the right as a modal and shows the selected volume. | [x] | [x] | [x] | Problem |
| FR-22 | The drawer shows these fields in label/value rows: Volume ID, Name tag, Instance ID, Region, Volume Type, State, Last attached (UTC), Utilization, Used, Current Size, Original Size, IOPS, Throughput, Cluster, Node Group, Eligibility and AutoScale status. | [x] | [x] | [x] | Problem |
| FR-23 | The drawer shows the eligibility notes, a "Volume tags" section with a tag-count chip, the volume's utilization charts (FR-33) and the review status. | [x] | [x] | [x] | Problem |
| FR-24 | A reviewed volume shows its saved note read-only, and a review record with Type (Review), By and Start Time (UTC). There is no edit or second-review action. | [x] | [x] | [x] | Problem |
| FR-25 | The close button, Escape and a click outside the drawer each dismiss it, except while a review is being submitted (FR-44). | [x] | [x] | [x] | Problem |
| FR-26 | Closing the drawer or opening another volume discards an unsaved review note (draft). An unreviewed volume always opens with an empty draft, never another volume's; a reviewed volume shows its saved note read-only (FR-24). A successful save removes the draft; a failed save keeps it while the drawer stays open, so that it can be retried. | [x] | [x] | [x] | Problem |
| FR-27 | The drawer content scrolls, while the review action stays visible in the drawer footer. | [x] | [x] | [x] | Problem |
| FR-28 | The fleet "Utilization over time" section has a range dropdown and two side-by-side panels, "Utilization" (%) and "Usage" (GiB). Next to the title it shows how many volumes have utilization data out of the total (for example "9 of 12 volumes with utilization data"). | [x] | [x] | [x] | Problem |
| FR-29 | The server computes the fleet series from each volume's utilization history, per timestamp: Utilization is the mean percentage and Usage is the sum of GiB used. Only volumes with a sample at that timestamp are included; volumes without one are left out, not counted as zero. The series is computed from the current data. | [x] | [x] | [x] | Problem |
| FR-30 | The fleet range offers "Last 3 hours" (the default) and "Last 24 hours". The server returns only samples inside the selected range. The fleet range is independent of the drawer's range. | [x] | [x] | [x] | Problem |
| FR-31 | The fleet section ignores the Volume view filter and the table's loaded rows. | [x] | [x] | [x] | Problem |
| FR-32 | When no volume has samples in the selected range, both fleet panels show "No Results". | [x] | [x] | [x] | Problem |
| FR-33 | The drawer shows two stacked panels for the selected volume, "Utilization" (%) and "Usage" (GiB). They are drawn from its history of samples taken every 30 minutes over the last 24 hours. | [x] | [x] | [x] | Problem |
| FR-34 | The drawer range offers "Last 3 hours" (the default) and "Last 24 hours", independently of the fleet range. The server returns only the selected volume's samples inside that range. | [x] | [x] | [x] | Problem |
| FR-35 | A volume with no samples in the selected range shows "No Results" in each drawer panel instead of an empty chart. | [x] | [x] | [x] | Problem |
| FR-36 | Opening another volume or changing the drawer range never shows data from the previous volume or range. | [x] | [x] | [x] | Problem |
| FR-37 | An unreviewed volume can be reviewed exactly once, and a note is required. The note input has a label and a character counter. | [x] | [x] | [x] | Problem |
| FR-38 | The server trims the submitted note and validates its actual content. A trimmed note of 1–500 characters is accepted. A missing, non-string, empty, whitespace-only or over-500-character note is rejected. Server validation is authoritative: it applies to every request, whatever the client checked, and any client-side check only gives earlier feedback. | [x] | [x] | [x] | Problem |
| FR-39 | The server rejects unknown volume IDs and repeat reviews with error responses. The UI shows the error and leaves the review status unchanged. | [x] | [x] | [x] | Problem |
| FR-40 | Validation and submission errors are understandable to the user. A blank-note error appears beside the note input. | [x] | [x] | [x] | Problem |
| FR-41 | A successful review saves only these fields: reviewed = true, the trimmed reviewNote, reviewedBy = "Automation", and reviewedAt. The server generates reviewedAt in UTC at save time; it is never a fixed value and never generated by the client. | [x] | [x] | [x] | Problem |
| FR-42 | A review keeps eligibility, AutoScale status and every other volume detail unchanged. | [x] | [x] | [x] | Problem |
| FR-43 | After a successful review, the table row, the drawer and "Needs review" update to match the server's response. | [x] | [x] | [x] | Problem |
| FR-44 | While a review save is in progress: Save review is disabled and shows a loading indicator inside the button; the note input and the drawer's close button are disabled; Escape and a click outside do not close the drawer; switching to another volume is blocked; duplicate submissions are prevented. Unrelated controls keep working. On success the drawer stays open and shows the review record (FR-24), and the volume's draft is removed (FR-26). On failure, FR-45 applies. | [x] | [x] | [x] | Problem |
| FR-45 | A failed save keeps the drawer open, the entered note (the volume's draft, FR-26) and the unreviewed status. It shows an error, re-enables the controls disabled under FR-44, and offers Retry. | [x] | [x] | [x] | Problem |
| FR-46 | During the initial page load, skeleton table rows and skeleton fleet chart panels are shown, and stat values are shown as unknown. Later loads (drawer details and charts, fleet or drawer range changes) each show their own loading state, and on failure their own error with Retry. Neither changes the state of the rest of the page. | [x] | [x] | [x] | Problem |
| FR-47 | An empty dataset shows zero in both stat cards, an empty table state and "No Results" in both fleet panels. An empty filtered result shows an empty table with its own message, and the stat values are unchanged. | [x] | [x] | [x] | Problem |
| FR-48 | A failed initial page load shows one error with a single Retry that reloads all initial page data, along with unknown stat values and no fleet charts. The fleet section follows the page's loading, empty and error states. | [x] | [x] | [x] | Problem |
| FR-49 | A local server serves all application data through an API, loading the fixtures into in-memory storage. It performs reads, filtering, pagination (FR-16), totals, per-filter counts, aggregation, time-range selection, validation and review saving from the actual input and its current data. At runtime no mock stands in for the server. | [x] | [x] | [x] | Problem |
| FR-50 | Saved reviews appear in every later server response that includes the reviewed volume or the review count, within the same dataset (FR-66), and survive a browser refresh while the server runs. Restarting the server may reset the data. | [x] | [x] | [x] | Problem |
| FR-51 | The server offers two datasets. Default Mode serves the 12 fixture volumes and reproduces the reference states. Scale Mode serves a separate dataset of 5,000 synthetic volumes; it is an extension beyond the brief (section 3.1). The dataset choice is independent of the demo scenarios in FR-52. | [x] | [x] | [x] | Suggested |
| FR-52 | URL query parameters, read when the application starts and not exposed as controls in the product UI, can: select the dataset (Default Mode or Scale Mode) and, independently of the dataset, simulate an empty dataset, an API error or network delay. | [x] | [x] | [x] | Developer |
| FR-53 | Missing values are shown as "N/A". A missing Name tag is shown as "No Name tag" in secondary text, with the Volume ID as the main label. "N/A" in Last attached means no timestamp was supplied; the UI does not suggest the volume was never attached. | [x] | [x] | [x] | Problem |
| FR-54 | Dates and review timestamps are shown in UTC, with dates as calendar dates (for example 11 Feb 2026). | [x] | [x] | [x] | Problem |
| FR-55 | Sizes use thousands separators and a muted GiB unit. Utilization is shown as a percentage. IOPS and Throughput are plain numbers with thousands separators. | [x] | [x] | [x] | Problem |
| FR-56 | AutoScale status is plain text with an info icon. | [x] | [x] | [x] | Problem |
| FR-57 | Eligibility appears as a badge with a distinct style for each category, and Instance ID as a chip in the light blue of the design specification, consistently in the table and the drawer. Review status is visually and semantically separate from eligibility and AutoScale status. | [x] | [x] | [x] | Problem |
| FR-65 | The drawer footer shows a short notice below Save review that only the review is saved and nothing changes in AWS. | [x] | [x] | [x] | Developer |
| FR-66 | Reviews are stored separately for each dataset: a review saved in one dataset never appears in the other. After a dataset switch, only the selected dataset's data and reviews are shown, with no data left over from the previous dataset. | [x] | [x] | [x] | Developer |
| NFR-1 | In Scale Mode (5,000 volumes), scrolling, filtering and opening the drawer stay responsive. Measurable targets are set in Optimizations (Q2-10). | [x] | [x] | [x] | Developer |
| NFR-2 | The number of table rows rendered at once stays bounded whatever the dataset size. Normal scrolling stays smooth, without visible blank gaps. | [x] | [x] | [x] | Developer |
| NFR-3 | In Scale Mode, the client never fetches the whole dataset at once for the table: rows are fetched incrementally, 50 at a time, as the user scrolls (FR-16). In Default Mode, one page can return all 12 volumes. | [x] | [x] | [x] | Developer |
| NFR-4 | A response to a superseded request (previous filter, volume, range or page set) is never applied to the current view. | [x] | [x] | [x] | Developer |
| NFR-5 | Server responses are the single source of truth. The table, drawer and stat cards never contradict each other. | [x] | [ ] | [ ] | Developer |
| NFR-6 | The application never performs an operation against AWS resources. | [x] | [x] | [x] | Problem |
| NFR-7 | All functionality works with the keyboard, including in rendered-on-demand table rows, and keyboard focus is always visible. | [x] | [ ] | [ ] | Problem |
| NFR-8 | Every interactive control has an accessible label, including the note input and both range dropdowns. | [x] | [x] | [x] | Problem |
| NFR-9 | Drawer focus handling: on open, focus moves to a suitable element inside the drawer, and it stays inside while the drawer is open. On close, focus returns to the element that opened the drawer if it still exists, and otherwise to the table. | [x] | [x] | [x] | Suggested |
| NFR-10 | Each chart has a text alternative summarizing its latest value and the selected range. | [x] | [x] | [x] | Problem |
| NFR-11 | Eligibility is conveyed by both text and color, never by color alone. | [x] | [x] | [x] | Problem |
| NFR-12 | The UI follows the supplied visual references and design specification: layout, hierarchy, palette, typography (Inter for body text; Outfit for the wordmark, titles, tabs and stat values; system sans-serif fallback), spacing, shapes and component styles (section 3.3). The visual hierarchy is the same across all request states. | [x] | [x] | [x] | Problem |
| NFR-13 | The layout matches the 1440 × 900 CSS pixel reference frame and adapts to laptop screens while staying readable. | [x] | [x] | [x] | Problem |
| NFR-14 | The client talks to the server only through its API, using typed contracts shared by both sides. | [x] | [x] | [x] | Developer |
| NFR-15 | Server business logic (filtering, pagination, counts, aggregation, validation, saving) can be unit-tested independently of the API handlers, and client formatting logic independently of the UI. | [x] | [x] | [x] | Developer |
| NFR-16 | Instructions for local setup and start-up are provided. | [x] | [x] | [x] | Problem |
| NFR-17 | At least one meaningful automated behavior check is included. | [x] | [x] | [x] | Problem |
| NFR-18 | The main flow and a validation or failure case are verified manually. A successful review, a rejected invalid request and the automated check can be demonstrated. | [x] | [x] | [x] | Problem |
| NFR-19 | The following are documented: coding-agent decisions that were verified or changed, trade-offs, unfinished work, and every extension to or departure from the brief listed in section 3.1. | [x] | [x] | [x] | Problem |
| FR-58 | Optional: The analyst can select two volumes and see them side by side. | [ ] | [ ] | [ ] | Problem |
| FR-59 | Optional: The comparison shows the most useful metrics (for example Current Size, Utilization, IOPS, Throughput) and adapts to small screens. | [ ] | [ ] | [ ] | Problem |
| FR-60 | Optional: The comparison keeps each volume's original details, eligibility and AutoScale status, and introduces no combined score or new category. | [ ] | [ ] | [ ] | Problem |
| FR-61 | Optional: After reviewing a volume, the analyst can record a planned action (Keep as is, Enable AutoScale, Migrate to gp3, Delete volume). The UI shows clearly when no plan has been recorded. | [ ] | [ ] | [ ] | Problem |
| FR-62 | Optional: A planned action is a record of intent only. It does not change review status, eligibility or anything in AWS. Destructive intent, such as Delete volume, is clearly distinguished from actual execution. | [ ] | [ ] | [ ] | Problem |
| FR-63 | Optional: Volumes whose utilization changed after their last review are identified and visually flagged. Fixture data demonstrates the case. | [ ] | [ ] | [ ] | Problem |
| FR-64 | Optional: Opening a flagged volume shows the relevant utilization change. The original eligibility is kept, and nothing suggests that the change affects eligibility. | [ ] | [ ] | [ ] | Problem |

**Category index:** shell and layout FR-1–2; stat cards FR-3–5; table and filtering FR-6–15; incremental loading FR-16–20; volume details FR-21–27, FR-65; fleet charts FR-28–32; volume charts FR-33–36; review FR-37–45; page states FR-46–48; server and data FR-49–52, FR-66; formatting FR-53–57; performance NFR-1–3; reliability NFR-4–6; accessibility NFR-7–11; design NFR-12–13; maintainability NFR-14–16; verification NFR-17–19; optional follow-ups FR-58–64.

### 2.1 Implementation status (reviewed 2026-12-23)

Every requirement was compared with the code on 2026-12-23; FR-53 and NFR-12 were completed afterwards. A checked box means that the requirement is met in full; partial work stays unchecked.

| Result | Count | Requirements |
| --- | --- | --- |
| Met in full | 76 of 78 mandatory | All not listed below |
| Partly met | 2 of 78 mandatory | NFR-5, NFR-7 |
| Not implemented | 7 optional | FR-58 to FR-64, not part of this attempt |

**Partly met**

| ID | What works | What is missing |
| --- | --- | --- |
| NFR-5 | Table, drawer and stat cards are updated together from the server's response, and late responses never undo a saved review | If the server saves a review but its answer is lost, the page shows "Needs review" until it is refreshed. After a filter change the table can then show "Reviewed" while the drawer and the count do not. Accepted by the developer |
| NFR-7 | Every action works with the keyboard, and focus is visible | (1) After Retry on the page error, the fleet charts or the table, no focus indicator is shown until the next key press. Accepted by the developer. (2) In Scale Mode, after scrolling far from a focused volume, Shift+Tab does not go to the previous volume, because only the rows near the visible area and the focused row are rendered. This follows the approved design (OPTIMIZATIONS.md, D6-4) |

**Minor notes**

- FR-57: the color of each eligibility category was checked by eye, not by an automated test. Accepted by the developer.
- NFR-7, NFR-10: chart tooltips need a pointer. The charts' text alternative gives the latest value and the range.

VERIFICATION.md, section 4, has the trade-offs and known limitations for the demo.

## 3. Scope and constraints

### 3.1 Scope decisions

- A local server with an API serves the fixtures and runs all authoritative business logic on in-memory data (FR-49, FR-50), as the brief requires. This replaces the earlier frontend-only decision; at runtime no mock stands in for the server.
- Extension beyond the brief: Scale support (Scale Mode in FR-51, FR-16–20, NFR-1–3) demonstrates load handling. The brief does not require it and puts pagination out of scope; it is in this attempt's scope (A2-2). Traditional pagination controls remain excluded.
- Addition to the brief: dataset selection and demo scenarios are available only through URL query parameters (FR-52), with reviews kept per dataset (FR-66). Mechanisms are decided in Architecture.
- Addition to the brief: a click outside also closes the drawer (FR-25). The brief names only the close button and Escape.
- Every item above is stated in the demo (NFR-19).
- Mechanism decisions (server framework, virtualization, overscan, shared UI components, layer and state separation, libraries, test tooling) belong to Architecture and Optimizations. The behavior they serve is captured in NFR-2, NFR-12, NFR-14 and NFR-15.

### 3.2 Data fields (drawer and review record)

All field names match the fixture.

| Label | Field |
| --- | --- |
| Volume ID / Name tag / Instance ID | `id` / `name` / `instanceId` |
| Region / Volume Type / State / Last attached | `region` / `volumeType` / `state` / `lastAttached` |
| Utilization / Used / Current Size / Original Size | `utilizationPct` / `usedGiB` / `currentSizeGiB` / `originalSizeGiB` |
| IOPS / Throughput | `iops` / `throughputMiBps` |
| Cluster / Node Group | `cluster` / `nodeGroup` |
| Eligibility / AutoScale status / Eligibility notes | `eligibility` / `autoscaleStatus` / `eligibilityNotes` |
| Volume tags / Utilization history | `tags` / `utilizationHistory` |
| Review status / Note / By / Start Time | `reviewed` / `reviewNote` / `reviewedBy` / `reviewedAt` |

### 3.3 Design constraints

Sidebar 220 px; top bar 60 px; content padding 24 px; drawer width 428 px; minimum table row height 58 px; fleet chart panels about 180 px tall; drawer chart panels about 160 px tall with a 12 px gap; primary drawer action at least 44 px tall; buttons and dropdown 36–40 px; card radius 12 px; button and input radius 8 px; primary color `#2151f5`. Further styling follows the design specification (NFR-12).

### 3.4 Acceptance criteria (Default Mode)

These reference states are verified in Default Mode. In Scale Mode only the behavioral criteria apply, not the exact counts (A2-3).

| State | Expected | Requirements |
| --- | --- | --- |
| Initial counts | 12 total, 10 needing review; 4 Supported, 3 Pending Setup, 5 Unsupported | FR-3, FR-4, FR-7 |
| Table | 12 volumes, 10 needing review, drawer closed, fleet range "Last 3 hours" | FR-2, FR-10, FR-21, FR-30 |
| Review | Selected volume's details and charts on "Last 3 hours"; empty note | FR-22–23, FR-26, FR-33–34, FR-37 |
| Chart empty | Volume without samples: both panels show "No Results" | FR-35, FR-53 |
| Validation | Blank-note error beside the input | FR-38, FR-40 |
| Saving | Note retained; loading indicator inside Save review; Save review, note input and close button disabled; Escape, outside click and volume switching have no effect | FR-25, FR-44 |
| Save error | Drawer stays open; note retained; error shown; controls re-enabled; Retry available | FR-26, FR-45 |
| Reviewed | Drawer stays open showing the saved note with Type, By and Start Time; no edit action; no draft remains; 9 needing review | FR-5, FR-24, FR-26, FR-43, FR-44 |
| Unsaved note discarded | Note typed, then drawer closed or another volume opened; every unreviewed volume opens with an empty note | FR-26, FR-36 |
| Refresh | A saved review is still shown after a browser refresh while the server runs | FR-50 |
| Dataset isolation | A review saved in Default Mode is absent in Scale Mode and present again on return | FR-52, FR-66 |
| Loading | Skeleton rows and chart panels, stat values unknown | FR-46 |
| Empty | Zero volumes, zero needing review, "No Results" in fleet panels | FR-47 |
| Load error | Error and Retry, stat values unknown, fleet charts not drawn | FR-48 |
| Empty filtered result | Empty table, stat values unchanged | FR-47 |
| Loading more | Existing rows visible while more load | FR-19 |
| Load more error | Existing rows visible, Retry for the next load | FR-20 |

## 4. Out of scope

Search; user-controlled sorting; traditional pagination controls; Filters panel functionality; charts other than the fleet and drawer panels; additional pages; exports; external integrations; authentication; authorization; databases; deployment; real AWS operations; editing or deleting saved reviews; real-time updates (SSE or WebSocket); dedicated test endpoints beyond what FR-52 needs, and extra product controls; persistent storage beyond the server's in-memory data (FR-50).

For discussion only, not implemented: production security, tenant isolation, scale beyond Scale Mode, and concurrent reviewers.

## 5. Assumptions

- A2-1: A single local server process with in-memory storage, started alongside the client, satisfies the brief's backend and storage requirements.
- A2-2: The 5,000-record support is an extension beyond the brief that is part of this attempt's core implementation scope.
- A2-3: Exact reference counts and states apply to Default Mode only. Scale Mode is verified by behavior.
- A2-4: Withdrawn: the dataset reset was removed after Version 1 (FU-4). Restarting the server restores the original data (FR-50).

## 6. Questions

All are resolved.

| ID | Question | Topic |
| --- | --- | --- |
| Q2-1 | Resolved: cursor-based (INTERFACES.md, D5-3). | Interface |
| Q2-2 | Resolved: limit 50, prefetch threshold 50 rows (OPTIMIZATIONS.md, D6-1). | Optimizations |
| Q2-3 | Resolved: TanStack Virtual, keyed by volume ID (ARCHITECTURE.md, D3-8). | Architecture |
| Q2-4 | Resolved: overscan 10 rows on each side (OPTIMIZATIONS.md, D6-3). | Optimizations |
| Q2-5 | Resolved: dynamic heights, minimum 58 px, measured with measureElement (OPTIMIZATIONS.md, D6-3). | Optimizations |
| Q2-6 | Resolved: Recharts behind shared chart components (ARCHITECTURE.md, D3-9). | Architecture |
| Q2-7 | Resolved: no invalidation after a review; affected cache entries are updated in place from the response (ARCHITECTURE.md, D3-11). | Architecture |
| Q2-8 | Resolved: pessimistic (ARCHITECTURE.md, D3-10). | Architecture |
| Q2-9 | Resolved: ranges end at the dataset's latest sample, `referenceTime` (DATA_MODEL.md, D4-5). | Data Model |
| Q2-10 | Resolved: proposed targets and measurement method (OPTIMIZATIONS.md, D6-10). | Optimizations |
| Q2-11 | Resolved: focus returns to the triggering element if mounted, otherwise to the table's scroll container (ARCHITECTURE.md, D3-13). | Architecture |
| Q2-12 | Resolved: Vitest with Testing Library, MSW and Supertest; what jsdom cannot show (layout, scrolling, visual fidelity) is checked in a browser (VERIFICATION.md). | Testing |
| Q2-13 | Resolved: the server keeps reviews in memory per dataset (FR-50, FR-66). | Architecture |
| Q2-14 | Resolved: a deterministic function of the fixture volumes (DATA_MODEL.md, D4-6). | Data Model |
