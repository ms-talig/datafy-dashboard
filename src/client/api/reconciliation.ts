// Per-store middleware that sees every API result before the reducer applies
// it. It latches which initial reads have succeeded, and
// keeps a saved review from being lost: on a save it records and applies the
// confirmed values (IF-13), and it merges them into any read that started
// before that save, so no frame shows stale review data (D6-6).
import { isAction, type Middleware } from '@reduxjs/toolkit';
import type { ListVolumesResponse, SaveReviewResult } from '../../../shared/api/contracts.ts';
import type { FleetStatistics, VolumeId, VolumeInfo } from '../../../shared/domain/types.ts';
import type { PageLoad, Reconciliation, StoreContext } from '../store/context.ts';
import { api } from './api.ts';
import type { ReadMeta } from './baseQuery.ts';
import { applyReviewResult, type ApiDispatch, type ApiState } from './reviewCacheUpdater.ts';

const { listVolumes, getStatistics, getFleetHistory, getVolume, saveReview } = api.endpoints;

function recordSuccess(pageLoad: PageLoad, action: unknown) {
  if (listVolumes.matchFulfilled(action)) pageLoad.list = true;
  if (getStatistics.matchFulfilled(action)) pageLoad.statistics = true;
  if (getFleetHistory.matchFulfilled(action) && action.meta.arg.originalArgs === '3h') {
    pageLoad.fleetHistory = true;
  }
}

function recordReview(
  reconciliation: Reconciliation,
  id: VolumeId,
  { volume, needsReview }: SaveReviewResult,
) {
  const version = ++reconciliation.reviewVersion;
  const { reviewed, reviewNote, reviewedBy, reviewedAt } = volume;
  const fields = { reviewed, reviewNote, reviewedBy, reviewedAt };
  reconciliation.reviews.set(id, { fields, version });
  reconciliation.needsReview = { value: needsReview, version };
}

/** The review of a volume, if it was saved after the read started. */
function newerReview({ reviews }: Reconciliation, id: VolumeId, readVersion: number) {
  const review = reviews.get(id);
  return review && review.version > readVersion ? review.fields : undefined;
}

/**
 * Covers every page, not only the new one: a next-page request copies the
 * loaded pages when it starts and writes them back when it ends.
 */
function mergePages(
  reconciliation: Reconciliation,
  pages: ListVolumesResponse[],
  readVersion: number,
) {
  return pages.map((page) => {
    let changed = false;
    const items = page.items.map((item) => {
      const review = newerReview(reconciliation, item.id, readVersion);
      if (!review || item.reviewed === review.reviewed) return item;
      changed = true;
      return { ...item, reviewed: review.reviewed };
    });
    return changed ? { ...page, items } : page;
  });
}

const mergeVolume = (
  reconciliation: Reconciliation,
  volume: VolumeInfo,
  readVersion: number,
): VolumeInfo => ({ ...volume, ...newerReview(reconciliation, volume.id, readVersion) });

function mergeStatistics(
  { needsReview }: Reconciliation,
  statistics: FleetStatistics,
  readVersion: number,
): FleetStatistics {
  return needsReview && needsReview.version > readVersion
    ? { ...statistics, needsReview: needsReview.value }
    : statistics;
}

/** A result without meta sent no request, so every confirmed value is newer. */
const readVersionOf = (meta: unknown) => (meta as ReadMeta | undefined)?.reviewVersion ?? 0;

function mergeRead(reconciliation: Reconciliation, action: unknown): unknown {
  if (listVolumes.matchFulfilled(action)) {
    const version = readVersionOf(action.meta.baseQueryMeta);
    const pages = mergePages(reconciliation, action.payload.pages, version);
    return { ...action, payload: { ...action.payload, pages } };
  }
  if (getVolume.matchFulfilled(action)) {
    const version = readVersionOf(action.meta.baseQueryMeta);
    return { ...action, payload: mergeVolume(reconciliation, action.payload, version) };
  }
  if (getStatistics.matchFulfilled(action)) {
    const version = readVersionOf(action.meta.baseQueryMeta);
    return { ...action, payload: mergeStatistics(reconciliation, action.payload, version) };
  }
  return action;
}

export const createReconciliationMiddleware =
  (context: StoreContext): Middleware<object, ApiState, ApiDispatch> =>
  (store) =>
  (next) =>
  (action) => {
    if (!isAction(action)) return next(action);
    // Set first, so the render caused by this action already sees it.
    recordSuccess(context.pageLoad, action);
    // RTK Query keeps no arguments for a shared mutation key (D3-10).
    if (saveReview.matchPending(action)) {
      context.submittedVolumeId = action.meta.arg.originalArgs.id;
    }
    if (saveReview.matchFulfilled(action)) {
      recordReview(context.reconciliation, action.meta.arg.originalArgs.id, action.payload);
      applyReviewResult(store.dispatch, store.getState(), action.payload);
    }
    return next(mergeRead(context.reconciliation, action));
  };
