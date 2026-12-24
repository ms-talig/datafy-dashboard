// HTTP contract shared by server and client (INTERFACES.md, IF-1 to IF-9).
import type {
  Dataset,
  StoredVolume,
  VolumeFilter,
  VolumeId,
  VolumeInfo,
  VolumeItem,
} from '../domain/types.ts';

// ---------- request context and scenarios (IF-1, IF-3) ----------

export const SCENARIO_TARGETS = [
  'initial',
  'list-more',
  'details',
  'fleet-history',
  'volume-history',
  'review',
] as const;
export type ScenarioTarget = (typeof SCENARIO_TARGETS)[number];

export type Scenario =
  | 'normal'
  | 'empty'
  | `error-${ScenarioTarget}`
  | `delay-${ScenarioTarget}`;

/**
 * Read once from the page URL and fixed for the whole application session. The
 * values are not validated by the client; the server does that.
 */
export interface RequestContext {
  dataset: Dataset;
  scenario: Scenario;
}

// ---------- filters on the wire (IF-2) ----------

export type WireFilter = 'all' | 'supported' | 'pending-setup' | 'unsupported';

export const WIRE_FILTER_BY_FILTER: Readonly<Record<VolumeFilter, WireFilter>> = {
  all: 'all',
  Supported: 'supported',
  'Pending Setup': 'pending-setup',
  Unsupported: 'unsupported',
};

export const FILTER_BY_WIRE_FILTER: Readonly<Record<WireFilter, VolumeFilter>> = {
  all: 'all',
  supported: 'Supported',
  'pending-setup': 'Pending Setup',
  unsupported: 'Unsupported',
};

// ---------- errors (IF-2) ----------

export const API_ERROR_CODES = [
  'INVALID_REQUEST',
  'INVALID_NOTE',
  'NOT_FOUND',
  'ALREADY_REVIEWED',
  'SERVER_ERROR',
] as const;
export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiError {
  code: ApiErrorCode;
  /** Understandable to the user (FR-40). */
  message: string;
}

// ---------- endpoints (IF-4 to IF-9) ----------

/** Paths include the /api prefix. IDs are URL-encoded. */
export const API_PATHS = {
  volumes: '/api/volumes',
  volume: (id: VolumeId) => `/api/volumes/${encodeURIComponent(id)}`,
  volumeHistory: (id: VolumeId) => `/api/volumes/${encodeURIComponent(id)}/history`,
  volumeReview: (id: VolumeId) => `/api/volumes/${encodeURIComponent(id)}/review`,
  fleetStatistics: '/api/fleet/statistics',
  fleetHistory: '/api/fleet/history',
} as const;

export interface ListVolumesResponse {
  items: VolumeItem[];
  totalMatching: number;
  /** Null when there are no more results. */
  nextCursor: string | null;
}

export interface SaveReviewBody {
  note: string;
}

export interface SaveReviewResult {
  volume: VolumeInfo;
  needsReview: number;
}

// ---------- constants ----------

/** Page size, also the server's default when `limit` is omitted (D6-1). */
export const LIST_PAGE_LIMIT = 50;
/** Fixed delay of `delay-{target}` scenarios (A5-2). */
export const SCENARIO_DELAY_MS = 1500;
/** Client request timeout; longer than the scenario delay (A5-2). */
export const CLIENT_TIMEOUT_MS = 10_000;

// ---------- server entry ----------

/** Options of `createApp(options)`, exported by server/app.ts and returning an Express application. */
export interface CreateAppOptions {
  /** Original data of the Default dataset, in fixture order. Never mutated by the server. */
  defaultVolumes: readonly StoredVolume[];
}
