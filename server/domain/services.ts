// Domain services (C-18): authoritative business logic, independent of HTTP.
// Every view is derived from the store on each call (D4-3).
import type { ListVolumesResponse, SaveReviewResult } from '../../shared/api/contracts.ts';
import type {
  Dataset,
  DatasetStore,
  FleetStatistics,
  FleetUtilizationHistory,
  StoredVolume,
  TimeRange,
  UtilizationSample,
  VolumeFilter,
  VolumeId,
  VolumeInfo,
  VolumeItem,
} from '../../shared/domain/types.ts';
import { validateNote } from '../../shared/domain/validation.ts';
import { encodeCursor, matchesFilter, type CursorPayload } from './cursor.ts';
import { DomainError } from './errors.ts';
import { samplesInRange } from './time-range.ts';

const REVIEWER = 'Automation';

export interface ListQuery {
  filter: VolumeFilter;
  limit: number;
  /** Null: first page. */
  after: CursorPayload | null;
}

function toItem(volume: StoredVolume): VolumeItem {
  const { id, name, instanceId, currentSizeGiB, utilizationPct } = volume;
  const { eligibility, autoscaleStatus, reviewed } = volume;
  return {
    id,
    name,
    instanceId,
    currentSizeGiB,
    utilizationPct,
    eligibility,
    autoscaleStatus,
    reviewed,
  };
}

/** Filters the whole dataset, then paginates in fixture order (FR-8, FR-9). */
export function list(
  dataset: Dataset,
  store: DatasetStore,
  { filter, limit, after }: ListQuery,
): ListVolumesResponse {
  const matching = [...store.volumes.values()].filter((volume) => matchesFilter(volume, filter));
  const start = after ? matching.findIndex(({ id }) => id === after.afterId) + 1 : 0;
  const page = matching.slice(start, start + limit);
  const last = page.at(-1);
  const hasMore = start + page.length < matching.length;

  return {
    items: page.map(toItem),
    totalMatching: matching.length,
    nextCursor:
      hasMore && last ? encodeCursor({ v: 1, dataset, filter, afterId: last.id }) : null,
  };
}

/** Counts over the whole dataset, independent of any filter (FR-4). */
export function statistics(store: DatasetStore): FleetStatistics {
  const result: FleetStatistics = {
    totalVolumes: store.volumes.size,
    needsReview: 0,
    eligibilityCounts: { Supported: 0, 'Pending Setup': 0, Unsupported: 0 },
  };
  for (const { eligibility, reviewed } of store.volumes.values()) {
    result.eligibilityCounts[eligibility] += 1;
    if (!reviewed) result.needsReview += 1;
  }
  return result;
}

/**
 * Mean utilization and summed usage per timestamp (FR-29). A volume without a
 * sample at a timestamp is left out of it, not counted as zero.
 */
export function fleetHistory(store: DatasetStore, range: TimeRange): FleetUtilizationHistory {
  const totals = new Map<number, { at: string; pct: number; usedGiB: number; count: number }>();
  let volumesWithData = 0;

  for (const { utilizationHistory } of store.volumes.values()) {
    const samples = samplesInRange(utilizationHistory, store.referenceTime, range);
    if (samples.length > 0) volumesWithData += 1;
    for (const { at, utilizationPct, usedGiB } of samples) {
      const time = Date.parse(at);
      const total = totals.get(time) ?? { at, pct: 0, usedGiB: 0, count: 0 };
      total.pct += utilizationPct;
      total.usedGiB += usedGiB;
      total.count += 1;
      totals.set(time, total);
    }
  }

  return {
    volumesWithData,
    samples: [...totals.entries()]
      .sort(([first], [second]) => first - second)
      .map(([, { at, pct, usedGiB, count }]) => ({
        at,
        averageUtilizationPct: pct / count,
        totalUsedGiB: usedGiB,
      })),
  };
}

function findVolume(store: DatasetStore, id: VolumeId): StoredVolume {
  const volume = store.volumes.get(id);
  if (!volume) throw new DomainError('NOT_FOUND', 'This volume does not exist.');
  return volume;
}

/** A copy of the volume without its history. */
function toInfo(volume: StoredVolume): VolumeInfo {
  const info: VolumeInfo & { utilizationHistory?: UtilizationSample[] } = { ...volume };
  delete info.utilizationHistory;
  return structuredClone(info);
}

export function details(store: DatasetStore, id: VolumeId): VolumeInfo {
  return toInfo(findVolume(store, id));
}

export function volumeHistory(
  store: DatasetStore,
  id: VolumeId,
  range: TimeRange,
): UtilizationSample[] {
  const { utilizationHistory } = findVolume(store, id);
  return structuredClone(samplesInRange(utilizationHistory, store.referenceTime, range));
}

/**
 * Saves the one review of a volume. Checks run in the order 404, 409, 400, and
 * only the four review fields change (FR-39, FR-41, FR-42).
 */
export function saveReview(store: DatasetStore, id: VolumeId, note: unknown): SaveReviewResult {
  const volume = findVolume(store, id);
  if (volume.reviewed) {
    throw new DomainError('ALREADY_REVIEWED', 'This volume has already been reviewed.');
  }
  const validation = validateNote(note);
  if (!validation.valid) throw new DomainError('INVALID_NOTE', validation.message);

  Object.assign(volume, {
    reviewed: true,
    reviewNote: validation.note,
    reviewedBy: REVIEWER,
    reviewedAt: new Date().toISOString(),
  });
  return { volume: toInfo(volume), needsReview: statistics(store).needsReview };
}
