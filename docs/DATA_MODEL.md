# Volume Review – Data Model

Builds on REQUIREMENTS.md (FR-1–FR-66, NFR-1–NFR-19) and ARCHITECTURE.md (C-1–C-21, D3-1–D3-17). Wire contracts belong to INTERFACES.md; cache behavior and lifetimes belong to OPTIMIZATIONS.md.

## 1. Shared domain types (C-20)

The server and the client share these types. Field names and nullability match the fixture data (REQUIREMENTS.md section 3.2).

```ts
type VolumeId = string;
type ISODateTime = string; // UTC, ISO 8601

type Eligibility = 'Supported' | 'Pending Setup' | 'Unsupported';
type AutoScaleStatus =
  | 'No AutoScaler'
  | 'Boot Volume'
  | 'Instance Stopped'
  | 'Unattached'
  | 'Unsupported Volume Size';
type VolumeType = 'gp2' | 'gp3' | 'io2';
type VolumeState = 'available' | 'in-use';
type TimeRange = '3h' | '24h';

interface VolumeTag { key: string; value: string; }
interface EligibilityNote { title: string; detail: string; }

interface UtilizationSample {
  at: ISODateTime;
  utilizationPct: number;
  usedGiB: number;
}

// Drawer details (FR-22–24): every volume field except the history.
interface VolumeInfo {
  id: VolumeId;
  name: string | null;
  instanceId: string | null;
  region: string;
  volumeType: VolumeType;
  state: VolumeState;
  lastAttached: ISODateTime | null;

  currentSizeGiB: number;
  originalSizeGiB: number;
  usedGiB: number | null;
  utilizationPct: number | null;
  iops: number;
  throughputMiBps: number;

  cluster: string | null;
  nodeGroup: string | null;

  eligibility: Eligibility;
  autoscaleStatus: AutoScaleStatus;
  eligibilityNotes: EligibilityNote[];
  tags: VolumeTag[];

  // Flat review fields (FR-41)
  reviewed: boolean;
  reviewNote: string | null;
  reviewedBy: string | null;
  reviewedAt: ISODateTime | null;
}

// Table row (FR-6)
type VolumeItem = Pick<
  VolumeInfo,
  | 'id' | 'name' | 'instanceId' | 'currentSizeGiB'
  | 'utilizationPct' | 'eligibility' | 'autoscaleStatus' | 'reviewed'
>;

// Stat cards and filter counts (FR-3–5, FR-7)
interface FleetStatistics {
  totalVolumes: number;
  needsReview: number;
  eligibilityCounts: Record<Eligibility, number>;
}

// Fleet charts (FR-28–32)
interface FleetUtilizationSample {
  at: ISODateTime;
  averageUtilizationPct: number;
  totalUsedGiB: number;
}
interface FleetUtilizationHistory {
  volumesWithData: number; // volumes with at least one sample in the selected range
  samples: FleetUtilizationSample[];
}
```

Review invariant: when `reviewed` is false, `reviewNote`, `reviewedBy` and `reviewedAt` are all null. When it is true, all three are non-null and `reviewNote` is trimmed, 1–500 characters (FR-38, FR-41).

## 2. Server storage model (C-19)

```ts
interface StoredVolume extends VolumeInfo {
  utilizationHistory: UtilizationSample[]; // every 30 minutes, ascending by `at`; may be empty
}

type Dataset = 'default' | 'scale';

interface DatasetStore {
  volumes: Map<VolumeId, StoredVolume>; // insertion order = fixture order (FR-9)
  referenceTime: ISODateTime | null;
}

type ServerStore = Record<Dataset, DatasetStore>;
```

- **Source of truth:** `StoredVolume` in its dataset's store is the only authoritative copy of a volume (NFR-5). C-18 derives `VolumeItem`, `VolumeInfo`, per-range `UtilizationSample[]`, `FleetStatistics` and `FleetUtilizationHistory` from it on each request. None of them is stored.
- **Derived on the server:**
  - `totalVolumes`: the number of volumes in the store.
  - `needsReview`: the count of `reviewed === false`.
  - `eligibilityCounts`: the count per eligibility.
  - The All Volumes filter count equals `totalVolumes`.
- **`referenceTime`:** the latest `at` across all volumes' histories. It is computed when the dataset is initialized, and is `null` when the dataset has no samples. Fleet and drawer ranges both select samples from `referenceTime` back 3 or 24 hours (FR-30, FR-34). With `null`, every range is empty and the charts show "No Results" (FR-32, FR-35).
- **`reviewedAt`:** real server UTC time at the moment of saving (FR-41). It is independent of `referenceTime`.
- **Default dataset:** the 12 fixture volumes, loaded as deep copies in fixture order.
- **Scale dataset (FR-51):** 5,000 volumes, generated as in section 3.
- **Demo scenarios:** empty, error and delay are simulated per request (A3-3) and never change a store.

## 3. Scale dataset generation (C-19)

A pure, deterministic function of the 12 fixtures. It uses no randomness and no current time, and runs again on every start.

- Output volume *i* (i = 1…5,000) is a deep copy of fixture ((i − 1) mod 12), in fixture order. The insertion order follows *i* (FR-9).
- `id`: index-based and distinct from fixture IDs, for example `vol-scale-00001` to `vol-scale-05000`.
- `name`: the source name with the same 5-digit index suffix as the ID, for example `orders-db-data-00001` for `vol-scale-00001`. The tag with key `Name` gets the same value. A null `name` stays null, and no `Name` tag is added.
- `instanceId`: unchanged from the source fixture. Several volumes may share an instance.
- Review fields: copied from the source fixture.
- Every other field is unchanged: eligibility, AutoScale status, sizes, utilization, `utilizationHistory`, eligibility notes and other tags.
- No object is shared between the two datasets.

## 4. Client state

```ts
type VolumeFilter = 'all' | Eligibility;

// UI slice (C-16, D3-6), in memory only
interface VolumeReviewUIState {
  selectedFilter: VolumeFilter;                        // initial 'all' (FR-7)
  selectedVolumeId: VolumeId | null;                   // initial null (FR-21)
  draftsByVolumeId: Partial<Record<VolumeId, string>>; // FR-26; only the open volume has one (FU-3)
}

// Global store
interface RootState {
  volumeReviewUI: VolumeReviewUIState;
  api: ReturnType<typeof api.reducer>; // API layer cache (C-14), managed by RTK Query
}
// In code: type RootState = ReturnType<typeof store.getState>;

// Component-local state
interface FleetChartsState { range: TimeRange; }  // C-4, initial '3h'
interface DrawerChartsState { range: TimeRange; } // C-10, initial '3h'
```

- **The `api` entry:** the cache's internal structure is managed by the library and not modelled by hand. It holds the list pages per filter, `VolumeInfo` per ID, `UtilizationSample[]` per (ID, range), `FleetStatistics`, `FleetUtilizationHistory` per range, and request and mutation status and errors (ARCHITECTURE.md section 3.2).
- **Derived values, never stored:**
  - `isDrawerOpen = selectedVolumeId !== null` (D3-6)
  - `isReviewed = volume.reviewed`
  - `draft = draftsByVolumeId[id] ?? ''`
  - `characterCount = draft.length`
  - `isNoteValid = 1 <= draft.trim().length && draft.trim().length <= 500`. This is a UX check only; the server's check is authoritative (FR-38).
  - The fleet caption is "`volumesWithData` of `FleetStatistics.totalVolumes` volumes with utilization data" (FR-28). `volumesWithData` counts volumes with at least one sample in the selected range, so it can differ between `3h` and `24h`.
  - Page state (D3-14).

## 5. Relationships

- A `Dataset` has one `DatasetStore`, which holds many `StoredVolume`s keyed by `VolumeId`. Each `StoredVolume` nests its own `UtilizationSample`s, which have no identity of their own.
- `VolumeInfo` and `VolumeItem` are projections of `StoredVolume`, not separate entities.
- `FleetUtilizationSample` is an aggregate over all volumes' samples that share the same `at` (FR-29).
- The client refers to volumes by ID only. `selectedVolumeId` and the keys of `draftsByVolumeId` refer to volumes in the dataset of the current page load. Volume data is never copied into the slice.

## 6. Ownership

| Item | Owner | Origin | Persistence | Scope |
| --- | --- | --- | --- | --- |
| `ServerStore`, `DatasetStore`, `StoredVolume` incl. review fields and history | C-19 | Server (fixtures or Scale generation; saved reviews) | Server, in memory, per dataset (FR-50, FR-66) | Server |
| `referenceTime` | C-19 | Server, computed at initialization | Server, in memory, per dataset | Server |
| `VolumeItem`, `VolumeInfo`, `UtilizationSample[]`, `FleetStatistics`, `FleetUtilizationHistory` | Derived by C-18; held in C-14 | Server | Cache | Global |
| Request and mutation status and errors | C-14 | Client | Cache | Global |
| `selectedFilter`, `selectedVolumeId`, `draftsByVolumeId` | C-16 | Client | Transient (lost on reload, FR-26) | Global |
| Fleet range | C-4 | Client | Transient | Local |
| Drawer range | C-10 | Client | Transient | Local |
| Derived values (section 4) | Their consuming components and selectors | Client | Not stored | Local |

## 7. Decisions

A checked box means that the statement was confirmed in the final code (2026-12-24); an unchecked box is partly met, as noted; "–" means withdrawn or out of scope.

| ID | Decision | Requirements | Implemented |
| --- | --- | --- | --- |
| D4-1 | Shared types in C-20, with `VolumeInfo` as the base entity. `StoredVolume` extends it with the history. `VolumeItem` is a pick from it. | FR-6, FR-22, NFR-14 | [x] |
| D4-2 | Review fields are flat everywhere (`reviewed`, `reviewNote`, `reviewedBy`, `reviewedAt`), with the invariant in section 1. There is no nested review object. | FR-24, FR-37–41 | [x] |
| D4-3 | `StoredVolume` in C-19 is the single source of truth. C-18 derives every view and every count per request, and none is stored. | FR-3–5, FR-7–8, FR-29, NFR-5 | [x] |
| D4-4 | `DatasetStore` holds the volume map in fixture order plus `referenceTime`. `ServerStore` has one entry per dataset. | FR-9, FR-51, FR-66 | [x] |
| D4-5 | `referenceTime` is computed at dataset initialization, is `null` without samples, and anchors both fleet and drawer ranges. `reviewedAt` is real server time. | FR-30, FR-32, FR-34–35, FR-41 | [x] |
| D4-6 | The Scale dataset is generated deterministically as in section 3. | FR-51–52 | [x] |
| D4-7 | Withdrawn: the dataset reset was removed after Version 1 (FU-4). | FR-52, FR-66 | – |
| D4-8 | `totalVolumes` exists only in `FleetStatistics`. The fleet caption takes its total from there. | FR-3, FR-28, NFR-5 | [x] |
| D4-9 | The global store holds `VolumeReviewUIState` and the API cache only. Chart ranges are local to C-4 and C-10, both starting at `3h`. | FR-17, FR-21, FR-26, FR-30, FR-34 | [x] |
| D4-10 | Drawer open, review status, the draft value, character count, note validity and the fleet caption are derived, never stored. | FR-21, FR-28, FR-37–38 | [x] |

## 8. Trade-offs and rejected alternatives

| Choice | Rejected alternative | Trade-off |
| --- | --- | --- |
| Flat review fields (D4-2) | A nested `review` object, or null | Matches the stored fields and needs no conversion; the "all null or all set" invariant is a rule, not a type guarantee |
| `referenceTime` stored per dataset (D4-5) | Derived per request, or the real current time | Computed once, and Default Mode always shows the fixture window |
| Deterministic Scale generation (D4-6) | Random synthetic data | The same dataset on every start, so it is testable; less varied, and instance IDs repeat |
| Chart range in the component (D4-9) | Range in the UI slice | Simpler, and the two ranges stay independent; a range is not kept when its component unmounts |
| Views derived per request (D4-3) | Stored precomputed views or counts | No copies to keep in sync; the server recomputes for every request |

## 9. Assumptions

- A4-1: Utilization histories do not change while the server runs, so `referenceTime` does not change.
- A4-2: Scale data demonstrates load behavior, not realism. Shared instance IDs and copied review records, with their original timestamps, are acceptable.
- A4-3: A dataset switch is a new application start (FR-52, D3-4). The UI slice therefore starts empty, and drafts never carry over between datasets (FR-66).
