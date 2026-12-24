# Datafy Fleet Manager – Volume Review

A single-screen dashboard for storage analysts, built with React and TypeScript on top of a local API server.

**Contents:** [Overview](#1-project-overview) · [Run it](#2-installation-and-running) · [Demo scenarios](#3-url-parameters-and-demo-scenarios) · [Architecture](#4-architecture-and-technical-decisions) · [Testing](#5-testing-and-verification) · [Documentation](#6-project-documentation) · [Limitations](#7-trade-offs-and-known-limitations)

## 1. Project Overview

Analysts use the Volume Review screen to see how storage volumes are used, check whether each one is eligible for autoscaling, and record that a person has reviewed it.

- **Fleet summary:** total volumes, volumes that need review, and utilization and usage charts for the last 3 or 24 hours.
- **Volumes table:** filter by eligibility (Supported, Pending Setup, Unsupported), with server-side counts and incremental loading.
- **Details drawer:** volume properties, eligibility notes, tags and the volume's own charts.
- **One-time review:** a required note of 1–500 characters, validated by the server. A saved review is read-only.

A review records human attention only. It never changes eligibility or AutoScale status, and the application performs no AWS operations. The sidebar navigation, the Filters button and the other header controls are decorative.

## 2. Installation and Running

**Prerequisites:** Git, npm and Node.js 24.15 or later in the 24.x line (verified with 24.20).

**1. Clone this repository and install the dependencies** from its root folder:

```sh
npm ci
```

**2. Start the client and the server**

```sh
npm run dev      # development, with reload
npm start        # or: production build
```

Open the **Local** URL printed in the terminal. The port can differ if the usual one is taken. Press `Ctrl+C` to stop.

The volume data supplied with the exercise is included at [`server/data/volumes.json`](server/data/volumes.json) and is loaded automatically. To use another file, set `VOLUMES_FIXTURE_PATH`.

The API server uses port 3001. If that port is taken, set `API_PORT`, for example `API_PORT=3002 npm run dev`; the client follows it.

## 3. URL Parameters and Demo Scenarios

Add these parameters to the printed URL. They are read when the page loads and can be combined.

| Parameter | Values | Default | Purpose |
| --- | --- | --- | --- |
| `dataset` | `default`, `scale` | `default` | Default Mode: the 12 supplied volumes. Scale Mode: 5,000 volumes generated from them |
| `scenario` | `normal`, `empty`, `error-{target}`, `delay-{target}` | `normal` | Simulates an empty dataset, a failed request or a 1.5-second delay |

The server rejects any other value, and the page then shows its load error.

### Datasets and empty data

| Query string | Result |
| --- | --- |
| *(none)* | Default Mode |
| `?dataset=scale` | Scale Mode: scroll to load more rows |
| `?scenario=empty` | Zero counts, an empty table and "No Results" in the charts |

### Errors and delays

Each target has an `error-` and a `delay-` version. An error scenario stays active, so Retry fails too; remove the parameter to recover.

| Target | Query strings | How to trigger it |
| --- | --- | --- |
| `initial` | `?scenario=error-initial`<br>`?scenario=delay-initial` | Open the page |
| `list-more` | `?dataset=scale&scenario=error-list-more`<br>`?dataset=scale&scenario=delay-list-more` | Scroll down the table. Needs Scale Mode, because Default Mode fits in one page |
| `details` | `?scenario=error-details`<br>`?scenario=delay-details` | Open a volume |
| `fleet-history` | `?scenario=error-fleet-history`<br>`?scenario=delay-fleet-history` | Change the fleet charts to "Last 24 hours" |
| `volume-history` | `?scenario=error-volume-history`<br>`?scenario=delay-volume-history` | Open a volume and look at its charts |
| `review` | `?scenario=error-review`<br>`?scenario=delay-review` | Open a volume that needs review, enter a note and save |

### Restoring the original dataset

Reviews are held in server memory, separately for each dataset. They survive a page refresh. To restore the original data, stop the server with `Ctrl+C` and start it again.

## 4. Architecture and Technical Decisions

**Stack:** React 19, TypeScript, Redux Toolkit with RTK Query, TanStack Virtual, Recharts, Radix UI primitives, CSS Modules, Vite and Express 5. Tests use Vitest, Testing Library, MSW and Supertest.

| Path | Contents |
| --- | --- |
| [`src/`](src/) | Client: features, shared UI, API layer and store |
| [`server/`](server/) | API server: HTTP handlers, domain services, in-memory stores and the volume data |
| [`shared/`](shared/) | API contract, domain types, validation and formatting used by both sides |
| [`test/integration/`](test/integration/) | Tests of the real client against the real server |

- **Client and server:** the server owns filtering, counts, aggregation, validation and saving. The client never computes totals from the rows it has loaded.
- **State:** RTK Query holds all server data. A small Redux slice holds the filter, the selected volume and unsaved notes. Chart ranges are local component state.
- **Caching:** volume details and history are kept for 10 minutes after last use, so reopening a volume is immediate. Changing the filter always reloads the list from its first page. There is no polling.
- **Reconciliation:** a save waits for the server, then updates the table, drawer and count from that one response, without refetching. A version number on each read stops a response that started before the save from overwriting it.
- **Pagination:** cursor-based, 50 rows per page. The next page is requested when 50 or fewer loaded rows remain below the visible area.
- **Virtualization:** only the visible rows, 10 more on each side and the focused row are rendered. Row heights are measured, so long values can wrap.

See the [architecture diagrams](docs/ARCHITECTURE.md#4-diagrams) and the [rejected alternatives](docs/ARCHITECTURE.md#6-trade-offs-and-rejected-alternatives).

## 5. Testing and Verification

```sh
npm test             # unit, component and integration tests
npm run typecheck
npm run lint         # one accepted warning, about TanStack Virtual
npm run build
```

The tests use synthetic data and do not read `server/data/volumes.json`.

[VERIFICATION.md](docs/VERIFICATION.md) records the evidence:

- [Automated test results](docs/VERIFICATION.md#1-automated-checks): 406 tests passed; type check, lint and build passed.
- [Performance measurements](docs/VERIFICATION.md#2-browser-measurements-2026-12-23): Scale Mode page ready in under 100 ms and a median scroll frame of about 16.6 ms, in headless Chromium on an Apple M3 Pro with the original fixture.
- [Manual testing checklist](docs/VERIFICATION.md#3-manual-checklist-developer): steps, expected results and the latest result of each. It marks the steps not repeated by hand since later changes.
- [Checks in this repository](docs/VERIFICATION.md#5-checks-after-the-move-to-this-repository): what was repeated after the project moved here.
- [Final checks before submission](docs/VERIFICATION.md#6-final-checks-before-submission): the latest run of the automated checks.
- [Coding-agent usage and decisions](docs/VERIFICATION.md#4-notes-for-the-demo-nfr-19).

## 6. Project Documentation

| Document | Contents |
| --- | --- |
| [REQUIREMENTS.md](docs/REQUIREMENTS.md) | Requirements, their status and scope |
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Components, data flow, [diagrams](docs/ARCHITECTURE.md#4-diagrams) and decisions |
| [DATA_MODEL.md](docs/DATA_MODEL.md) | Domain types and data rules |
| [INTERFACES.md](docs/INTERFACES.md) | HTTP API and client contracts |
| [OPTIMIZATIONS.md](docs/OPTIMIZATIONS.md) | Performance design and targets |
| [VERIFICATION.md](docs/VERIFICATION.md) | Test results, measurements and manual checklist |

## 7. Trade-offs and Known Limitations

**Accepted limitations**

- Data is in memory only, so saved reviews are lost when the server stops.
- There is no authentication and no support for concurrent reviewers. The API listens on localhost only.
- If the server saves a review but its response is lost, the page can keep showing "Needs review" until it is refreshed.
- After Retry outside the drawer, no focus indicator is shown until the next key press.
- In Scale Mode, after scrolling far from a focused volume, `Shift+Tab` does not go to the previous volume.
- Chart tooltips need a pointer. Each chart has a text alternative with its latest value and range.

**Extensions beyond the original exercise**

- Scale Mode, with incremental loading and virtualization.
- Dataset selection and demo scenarios through URL parameters.
- Clicking outside the drawer closes it, except while a review is being saved.

**Optional features not implemented**

- Side-by-side comparison of two volumes.
- Recording a planned action after a review.
- Flagging volumes whose utilization changed after their review.
