# Verification

Sections 1 to 4 record the verification done during development, before the project was moved to this standalone repository. Section 5 records the checks repeated after the move, and section 6 the final checks before submission.

Automated results and browser measurements were produced by a coding agent running the commands and scripts described here. The manual checklist was carried out by the developer.

Two versions are named in this document: **Version 1**, the first complete version (2026-12-23), and the **final implementation** (2026-12-24), which includes the follow-up changes in section 3.5.

## 1. Automated checks

**Result for the final implementation**, run on 2026-12-24 before the move:

| Command | Result |
| --- | --- |
| `npm test` | 57 files, 406 tests passed (client 48 files, 238 tests; node 9 files, 168 tests), including the integration scenarios I-1 to I-9 (`test/integration/`). The two Vitest projects were run separately, in parallel |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors, 1 accepted warning (`react-hooks/incompatible-library`, explained below) |
| `npm run build` | Passed, with Vite's note that the JavaScript bundle is larger than 500 kB (885 kB, 266 kB compressed) |

**Accepted lint warning:** `react-hooks/incompatible-library` on `useVirtualizer` in `src/features/volumes/useVirtualRows.ts`. TanStack Virtual returns functions whose results change while their references stay the same, so React Compiler skips the hook that calls it. The project does not run React Compiler, and the table and its rows are not memoized, so nothing can become stale. The warning is not suppressed, so that it stays visible if this changes.

**Earlier results** (all passed)

| Version | Tests | What changed the number |
| --- | --- | --- |
| Version 1 | 413 | — |
| After the follow-up round (2026-12-23) | 405 | Reset tests removed (FU-4); tests added in the follow-up round |
| Final implementation, after the fixes for FR-53 and NFR-12 | 406 | One test for the title of the error state |

The integration tests run the real client against the real server over HTTP. With the stale-read protection removed in a temporary copy, both I-6 tests failed, so they do detect that defect.

## 2. Browser measurements (2026-12-23)

Measured on Version 1, and repeated after the follow-up round as stated below the table. Not measured again after the fixes for FR-53 and NFR-12, which do not change how rows are loaded or rendered.

Production build, original fixture, headless Chromium (Playwright build 1248), 1440 x 900, Apple M3 Pro, 36 GB. Driven by a script; not a substitute for the manual check in a normal browser.

| Metric (OPTIMIZATIONS.md, section 3) | Target | Measured |
| --- | --- | --- |
| Initial page ready, Scale Mode | < 1 s | 82–99 ms, 5 runs |
| Filter results ready | < 300 ms | 18–19 ms, 5 runs |
| Drawer details ready | < 300 ms | 21–24 ms, 5 runs |
| Scrolling, 400 steps of 40 px | About 60 FPS | Median frame 16.6 ms, p95 18.3 ms, worst 19.5 ms |
| Mounted rows | Visible + overscan + focused | At most 30 |
| Blank gaps at the viewport center | None | 0 of 400 frames |
| Duplicate requests while scrolling | 0 | 0 of 4 |
| Requests caused by a save, beyond the save | 0 | 0 (test I-4) |
| Stale responses displayed | 0 | 0 (tests I-6) |
| Table rows rerendered while typing a note | 0 | 0 (`test/integration/typing.test.tsx`, real store) |

Repeated after the follow-up round: page ready 78–97 ms, filter 19–49 ms, drawer 23–32 ms, median frame 16.7 ms, at most 30 mounted rows, no blank frames, no console message.

Prefetch threshold: Scale Mode's first load sends two list requests, because the first 50 rows are already within the threshold of 50. Scrolling about 275 rows sent 4 more. No tuning is proposed.

Layout and behavior confirmed: top bar 60 px, drawer 428 px, rows at least 58 px (66–106), Save review 44 px high and visible at the top, middle and end of the drawer, sticky table header, no horizontal page scroll at 1440 or 1280 px, bundled fonts loaded, focus into the drawer on open and back to the volume on close, focus to the note after a blank submission, no console message.

Found in this check or in the first code review, corrected, and confirmed in the browser: focus stays in the drawer during and after a failed save; a focused row stays clear of the sticky header, also after the header grows in a narrower window; the header text has the specified weight; the focus ring of the table area is complete; Help stays at the bottom of the window; a 19-character instance ID fits on one line.

## 3. Manual checklist (developer)

This is the current checklist, for the final implementation. The results were recorded before the move to this repository. The original wording and results of the steps that changed since Version 1 are in section 3.6.

Preparation: `npm start` in the project folder, then a normal Chrome window at 1440 x 900 on the URL printed in the terminal. Run the parts in order. Saved reviews stay until the server stops, so "restart the server" means `Ctrl+C` and `npm start` again.

The last column gives the developer's most recent result. No manual check has been repeated on the final version as a complete round.

- **Version 1:** passed in the manual round of 2026-12-23, and not repeated since.
- **FU-n, FR-53, NFR-12:** the developer checked that change before approving its commit, after being given these actions to try.
- **Recheck:** later changes touch what the step covers, and the developer has not repeated the step.

### 3.1 Main flow, Default Mode

| # | Do | Expect | Developer's result |
| --- | --- | --- | --- |
| 1 | Restart the server and open `/` | 12 total and 10 needing review; the view list shows 4 Supported, 3 Pending Setup, 5 Unsupported; 12 rows; drawer closed; fleet range "Last 3 hours" | 10 needing review after a restart: FU-4. The rest: Version 1 |
| 2 | Choose each volume view | Rows and result line match the count; stat cards and fleet charts do not change; the focus ring in the open list is complete | List appearance: FU-1. The rest: Version 1 |
| 3 | Open a volume that needs review | Its details and two charts on "Last 3 hours"; empty note | Version 1 |
| 4 | Open a volume whose Utilization is "N/A" | Both chart panels show "No Results" | Version 1 |
| 5 | Save an empty note | Error beside the note, focus in the note, nothing saved | Version 1 |
| 6 | Type a note, close the drawer, open another volume, then return to the first | Both volumes open with an empty note: the draft was discarded | FU-3 |
| 6a | Click outside the drawer. Open a volume again, click inside the drawer and change its range | The click outside closes the drawer; the actions inside leave it open | FU-2 |
| 7 | Type a note, refresh the page without closing the drawer, and open the volume | The unsaved note is gone | Version 1 |
| 8 | Save a note | Drawer stays open with the note, Type, By and Start Time; no edit action; the row shows "Reviewed"; 9 needing review | Count: FU-4. The rest: Version 1 |
| 9 | Refresh the page | The review is still there, 9 needing review | Version 1 |
| 10 | Open `/?dataset=scale`, then `/` | Scale Mode does not show the review from step 8 (4,167 of 5,000 need review); Default Mode still does | FU-4 |
| 11 | Restart the server and open `/` | 10 needing review again | FU-4 |

### 3.2 Loading and error states

| # | Do | Expect | Developer's result |
| --- | --- | --- | --- |
| 12 | `/?scenario=delay-initial` | Skeleton rows and chart panels, unknown stat values, then the data | Version 1. **Recheck** (NFR-12 changed how the page chooses its state) |
| 13 | `/?scenario=empty` | Zero volumes, zero needing review, "No Results" in the fleet panels | Version 1. **Recheck** (same reason) |
| 14 | `/?scenario=error-initial` | One error with one Retry, inside the table frame with its column headers, titled "Unable to load volumes"; unknown stat values; no fleet charts | NFR-12 |
| 15 | `/?scenario=error-review`: save a note, press Retry, then close and reopen the volume | Drawer stays open, note kept, error with Retry, controls enabled again; Retry fails the same way; after reopening, the note is empty and the error is gone | FU-3 |
| 16 | `/?scenario=delay-review`: save a note and, while it saves (about 1.5 seconds), press Escape and click outside. After the save, click outside again | While saving: indicator in Save review; note, Save and close disabled; the drawer stays open. Then the saved review is shown, and the click outside closes the drawer | Click outside: FU-2. The rest: Version 1 |
| 17 | `/?dataset=scale&scenario=delay-list-more`: scroll down | Loaded rows stay visible while more load | Version 1 |
| 18 | `/?dataset=scale&scenario=error-list-more`: scroll down | Loaded rows stay visible, with Retry for the next rows | Version 1 |

### 3.3 Keyboard, design and scale

| # | Do | Expect | Developer's result |
| --- | --- | --- | --- |
| 19 | Restart the server and open `/`. Keyboard only: choose a view, open a volume, save a note, close | Everything works; focus is always visible, stays in the drawer while it is open and returns to the volume on close. (The known exception after Retry, section 4, is not part of this step) | Version 1. **Recheck** (FU-2 and FU-3 changed the drawer) |
| 20 | Keyboard only: press Tab until focus is on a volume far down the table, then Shift+Tab upwards | The focused volume is never covered by the table header | Version 1 |
| 21 | Compare the page and the drawer with the design specification and screenshots at 1440 x 900 | Same layout, colors and type, except the known differences below | Parts: FU-1, FU-5, FU-6, FR-53, NFR-12. **Recheck** as a whole |
| 22 | Narrow the window to 1280 px | No horizontal page scroll; everything stays readable | Version 1. **Recheck** (icons and arrows were added later) |
| 23 | `/?dataset=scale`: scroll fast, filter, open a volume | Feels smooth, no blank rows; the measurements in section 2 are acceptable | Version 1 |

**Known differences from the screenshots (step 21).** The screenshots are guidance; the design specification takes precedence.

- After a failed save, Retry appears with the error and Save review keeps its label (approved decision).
- Review record values are left-aligned, and Start Time has no seconds. The specification states neither.
- Stat values are 24 px, the largest size the specification allows; the screenshots show them larger.
- The Volume view dropdown is as wide as its content, narrower than in the screenshots. The specification gives only its height.
- When the initial load fails, the Volume view dropdown is disabled and gray, because its counts are unknown. The screenshot shows it in its normal color.

### 3.4 Demo evidence

| # | Do | Expect | Developer's result |
| --- | --- | --- | --- |
| 24 | On `/`, run the request below in the DevTools console with the ID of a volume that shows "Needs review" | Status 400 and code `INVALID_NOTE`; the volume is unchanged after a refresh | Version 1 |
| 25 | `npm test` | All tests pass | Version 1. Latest automated run: section 1 |

```js
await fetch('/api/volumes/VOLUME_ID/review?dataset=default', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ note: '   ' }),
}).then(async (r) => [r.status, await r.json()]);
```

An empty filter result cannot be reached with the fixture, because every view has volumes; `pageStates.test.tsx` covers it.

**Scripted browser check (2026-12-24, final implementation).** Headless Chromium with the production build and the original fixture, run by a coding agent. It is not a manual check and does not replace a recheck by the developer. As expected, with no console message:

- step 1 (10 needing review), 6, 6a, 7, 12, 13 and 16;
- step 19 with the fleet range dropdown instead of the volume view: focus moved into the drawer, stayed there after the save, and returned to the volume with a visible indicator.

A second script on the same version checked the behavior described in OPTIMIZATIONS.md, again with no console message:

- scrolling up through rows not measured before: the visible rows moved at most 0.5 px from the expected position;
- appending a page and saving a review: the visible rows did not move, and the save sent only its own request;
- reopening a volume: no request;
- quickly opening another volume, or changing the drawer range while the first one loads: only the current volume and range were shown.

### 3.5 History: findings of the manual round and their resolution (2026-12-23)

This section is a record, not a list of open work. The developer accepted Version 1 with FU-1 to FU-4 open, so none of these changes is in Version 1; FU-5 and FU-6 were raised later. Each was handled on its own, with a separate commit and the developer's approval. All are resolved. Step numbers refer to the Version 1 checklist (section 3.6).

| ID | Finding | Decision | Affects |
| --- | --- | --- | --- |
| FU-1 | Volume view list: the rounded corners are covered by the option background in the hover and selected states | **Done** (2026-12-23): the clipped part was the focus ring; it is now drawn inside the option. Checked and approved by the developer | NFR-12, `src/ui/` Select |
| FU-2 | Clicking outside the drawer does not close it | **Done** (2026-12-23): enabled, except while a review is being saved, when a click outside also no longer moves focus out of the drawer. The exercise names only the close button and Escape, so this is an addition; FR-25 was reworded. Checked and approved by the developer | FR-25, FR-44, `src/ui/` ModalDrawer |
| FU-3 | An unsaved note is kept when the drawer closes or another volume is opened | **Done** (2026-12-23): discarded in both cases, as the exercise requires, together with the message of an earlier failed save. A failed save keeps the note for Retry while the drawer stays open. FR-26 was reworded, which replaces the expectation of step 6. Checked and approved by the developer | FR-26, FR-45, section 3.4 |
| FU-4 | `/?reset=true` did not restore the original data | **Done** (2026-12-23): removed instead of fixed: client, server, endpoint, tests and documents. Scale Mode and the request scenarios stay. Restarting the server restores the original data, which replaces `/?reset=true` in steps 1, 11 and 19. Checked and approved by the developer | FR-52, FR-66, IF-10, D5-9 |
| FU-5 | The stat cards had no icons, unlike the screenshots (raised after the manual round) | **Done** (2026-12-23): decorative icons added to both cards. Checked and approved by the developer | NFR-12, `src/ui/` StatCard |
| FU-6 | The account chip had no chevron and Help had no arrow, unlike the screenshots | **Done** (2026-12-23): both added as decoration. Approved by the developer | FR-1, NFR-12, `src/features/shell/` |

**FU-4, reproduction attempt:** in headless Chromium the reset restored the data after a saved review in both datasets (four variants). It has no effect when the value is not exactly `true`, and it resets only the dataset in the URL. The cause of the failure in the manual round is not known.

From the last code review, on Version 1:

- The missing focus indicator after Retry was accepted by the developer as a known limitation (section 4).
- List keys that were not unique were fixed after Version 1: tags are identified by their key, notes by title and detail. Two identical notes would still collide.
- The colors of the eligibility badges have no automated test. The developer accepted this: the colors are correct and were checked by eye.

No critical or major review finding is open. The changes made after the last code review were checked and approved by the developer, but did not go through another review round.

### 3.6 History: Version 1 checklist steps that changed (2026-12-23)

Original wording and results, for reference only; do not run these. `/?reset=true` no longer exists. The developer gave the results for the round as a whole: every step passed except the reset and the list corners. Steps not listed here kept their action and expectation, apart from the list appearance added to step 2 and the Scale Mode count added to step 10, and passed.

| # | Do | Expect | Result in Version 1 |
| --- | --- | --- | --- |
| 1 | Open `/?reset=true` | 12 total and 10 needing review; the view list shows 4 Supported, 3 Pending Setup, 5 Unsupported; 12 rows; drawer closed; fleet range "Last 3 hours"; `reset` leaves the URL | Pass for the initial state; the reset itself failed (FU-4) (2026-12-23) |
| 6 | Type a note, close, open another volume, return to the first | The other volume has its own empty note; the first note is restored | Pass (2026-12-23) |
| 7 | Refresh the page and open the first volume | The unsaved note is gone | Pass (2026-12-23) |
| 11 | Open `/?reset=true` | 10 needing review again | **Fail**: the original data was not restored (FU-4) (2026-12-23) |
| 14 | `/?scenario=error-initial` | One error with one Retry, unknown stat values, no fleet charts | Pass (2026-12-23) |
| 15 | `/?scenario=error-review`: save a note | Drawer stays open, note kept, error with Retry, controls enabled again; Retry fails the same way | Pass (2026-12-23) |
| 16 | `/?scenario=delay-review`: save a note and, while it saves, press Escape and click outside | Indicator in Save review; note, Save and close disabled; the drawer stays open; then the saved review | Pass (2026-12-23) |
| 19 | `/?reset=true`, keyboard only: choose a view, open a volume, save a note, close | Everything works; focus is always visible, stays in the drawer while it is open and returns to the volume on close | Pass (2026-12-23) |
| 21 | Compare the page and the drawer with the design specification and screenshots at 1440 x 900 | Same layout, colors and type. Known differences: no stat card icons; no chevron in the account chip; no arrow beside Help; the page error replaces the whole table, without its own title; after a failed save, Retry appears with the error and Save review keeps its label; review record values are left-aligned; Start Time has no seconds | Pass, except the clipped corners of the Volume view list (FU-1) (2026-12-23) |

## 4. Notes for the demo (NFR-19)

**Extensions and departures from the brief** (REQUIREMENTS.md, section 3.1)

- Scale support with 5,000 generated volumes, incremental loading and virtualization goes beyond the brief.
- Dataset selection and demo scenarios exist only as URL parameters. Reviews are kept separately for each dataset.
- A click outside the drawer also closes it, except while a review is being saved. The brief names only the close button and Escape.

**Developer decisions on the supplied materials**

- Default Mode uses the original 12-volume fixture, tracked in this repository at `server/data/volumes.json`, unmodified. The automated tests use synthetic data instead.
- The design specification takes precedence over the screenshots, which are guidance.
- The table header reads "AutoScale", the column name in the design specification. The brief lists the column's content as "AutoScale status"; the drawer uses that full name.

**How coding agents were used**

- Coding agents were used throughout: to question and review the design, write the code and tests, run the automated checks and browser measurements, and review the code.
- The developer led the design, decided the open questions, approved the design and the implementation, and carried out the manual checks in section 3.
- Agent output was not accepted on its own word. It was checked against the numbered requirements, by automated tests, by measurements in a browser, by a separate review of the code, and by hand.

**Coding-agent decisions that were verified or changed**

- The planned drawer footer would have been hidden until the user scrolled down. The plan was corrected before coding, and the result was measured in a browser.
- RTK Query can restore old rows when a next page is loading during a save. This was found by reading the library, and saved reviews are now merged into every page.
- The list restart was simplified during implementation: the list hook subscribes again by itself.

**Trade-offs**

- Data is held in memory and lost when the server stops.
- An aborted or late response is never trusted for reviews; explicit versions cost a small amount of metadata.
- `limit` has no upper bound on the server; the client always asks for 50.
- Chart tooltips work with a pointer only; the text alternative gives the latest value.
- Only the rows near the visible area and the focused row are rendered (D6-4). In Scale Mode, after scrolling far from a focused volume, Shift+Tab therefore does not go to the previous volume.

**Known limitations (accepted by the developer, 2026-12-23)**

- If the server saves a review but its answer is lost or takes longer than 10 seconds, the client shows an error. Retry is then rejected because the volume is already reviewed, and the page keeps showing "Needs review" until it is refreshed. A filter change in between loads the list again, so the table then shows "Reviewed" while the drawer and the Needs review count still show the old state. FR-39 leaves the status unchanged after a rejected repeat review. The server is on the same machine, so this is unlikely.
- After Retry on the page error, the fleet charts or the table, the pressed button disappears and no focus indicator is shown until the next key press. The next Tab continues from the same area, so everything stays reachable by keyboard. A fix that outlined the reloading area was tried and declined because of its appearance. The drawer is not affected.

**Unfinished work**

- NFR-5 and NFR-7 are partly met; REQUIREMENTS.md, section 2.1, states what is missing.
- FR-58 to FR-64 are optional and out of scope.

## 5. Checks after the move to this repository

Run on 2026-12-24 by a coding agent, in this repository, after a fresh `npm ci`. The move changed the location of the volume fixture and its default path in `server/main.ts`, the package name, configuration entries, comments and test labels. Application behavior was not changed.

| Check | Result |
| --- | --- |
| `npm test` | 57 files, 406 tests passed |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors, the 1 accepted warning described in section 1 |
| `npm run build` | Passed, with the same note about the bundle size |
| `npm start` and `npm run dev` | Both started, with the included fixture and no `VOLUMES_FIXTURE_PATH` |
| Fixture `server/data/volumes.json` | Identical to the supplied file: SHA-256 `3c7a086cd75d7e3d0482e26ae72704b37fe53d932c92a212c84d14de2f0bc983` |

**Scripted browser check**, in headless Chromium at 1440 x 900. The first four points were checked with both start commands, the last two with `npm start` only:

- Default Mode shows the 12 fixture volumes in order, 10 needing review; Scale Mode has 5,000 volumes, 4,167 needing review, and loads 50 rows first;
- a review was saved and shown read-only, the count changed to 9, and it survived a refresh;
- the review did not appear in Scale Mode;
- the bundled fonts loaded, with no failed asset and no console message in the two normal modes;
- `empty`, an invalid dataset, and the `error-` and `delay-` scenarios of all six targets behaved as the README describes;
- after a restart, 10 volumes needed review again.

**Not repeated after the move:** the manual checklist (section 3), including the steps marked **Recheck**; the performance measurements (section 2); the keyboard and focus checks; and the full visual comparison with the design specification.

## 6. Final checks before submission

Run on 2026-12-24 by a coding agent, in this repository, after the architecture diagrams were added and a fresh `npm ci`. Only documentation and diagrams changed since section 5; no application code, test, configuration or dependency changed.

| Check | Result |
| --- | --- |
| `npm ci` | Passed, 0 vulnerabilities reported |
| `npm test` | 57 files, 406 tests passed |
| `npm run typecheck` | Passed |
| `npm run lint` | 0 errors, the 1 accepted warning described in section 1 |
| `npm run build` | Passed, with the same note about the bundle size (885 kB, 266 kB compressed) |
| `npm start` and `npm run dev` | Both started with the included fixture and no `VOLUMES_FIXTURE_PATH`. Through each, the page HTML was served and the API returned 12 volumes with 10 needing review (Default Mode), and 5,000 with 4,167 needing review (Scale Mode) |
| Fixture `server/data/volumes.json` | SHA-256 unchanged from section 5 |
| Architecture diagrams | Read and compared with the code; no material difference found |
| Relative links in `README.md` and `docs/` | All resolve |

**Not repeated in this round:** any check in a browser, including the scripted check in section 5; the manual checklist (section 3), including the steps marked **Recheck**; the performance measurements (section 2); and the keyboard, focus, accessibility and visual checks.
