// Per-store context. It reaches the base query, middleware and
// hooks as the thunk extra argument, so one module-level API serves every store.
import type { RequestContext } from '../../../shared/api/contracts.ts';
import type { VolumeId, VolumeInfo } from '../../../shared/domain/types.ts';

/** Which of the three initial reads have succeeded at least once (D3-14). */
export interface PageLoad {
  list: boolean;
  statistics: boolean;
  fleetHistory: boolean;
}

/** The review fields a save has confirmed. */
export type ReviewFields = Pick<
  VolumeInfo,
  'reviewed' | 'reviewNote' | 'reviewedBy' | 'reviewedAt'
>;

/** Not a copy of server data: only what saves have confirmed, and when (D6-6). */
export interface Reconciliation {
  reviewVersion: number;
  readonly reviews: Map<VolumeId, { fields: ReviewFields; version: number }>;
  needsReview: { value: number; version: number } | null;
}

export interface StoreContext {
  readonly reconciliation: Reconciliation;
  readonly pageLoad: PageLoad;
  readonly request: RequestContext;
  /** Put before every API path. Empty: same origin. */
  readonly baseUrl: string;
  /** Volume of the latest review submission. */
  submittedVolumeId: VolumeId | null;
}

export function createStoreContext(request: RequestContext, baseUrl: string): StoreContext {
  const pageLoad = { list: false, statistics: false, fleetHistory: false };
  const reconciliation = { reviewVersion: 0, reviews: new Map(), needsReview: null };
  return { request, baseUrl, submittedVolumeId: null, pageLoad, reconciliation };
}
