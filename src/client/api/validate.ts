// Proportionate shape checks of incoming responses: the envelope and the fields
// the client reads or merges. A failed check becomes INVALID_RESPONSE.
import {
  API_ERROR_CODES,
  type ApiError,
  type ListVolumesResponse,
  type SaveReviewResult,
} from '../../../shared/api/contracts.ts';
import type {
  FleetStatistics,
  FleetUtilizationHistory,
  UtilizationSample,
  VolumeInfo,
  VolumeItem,
} from '../../../shared/domain/types.ts';

type Fields = Record<string, unknown>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown) => typeof value === 'string';
const isNumber = (value: unknown) => typeof value === 'number' && Number.isFinite(value);
const isNullableString = (value: unknown) => value === null || isString(value);
const isNullableNumber = (value: unknown) => value === null || isNumber(value);

export function isApiError(value: unknown): value is ApiError {
  return (
    isObject(value) &&
    isString(value.message) &&
    API_ERROR_CODES.some((code) => code === value.code)
  );
}

function isVolumeItem(value: unknown): value is VolumeItem {
  return (
    isObject(value) &&
    isString(value.id) &&
    isNullableString(value.name) &&
    isNullableString(value.instanceId) &&
    isNumber(value.currentSizeGiB) &&
    isNullableNumber(value.utilizationPct) &&
    isString(value.eligibility) &&
    isString(value.autoscaleStatus) &&
    typeof value.reviewed === 'boolean'
  );
}

export function isVolumeInfo(value: unknown): value is VolumeInfo {
  if (!isObject(value) || !isVolumeItem(value)) return false;
  const fields: Fields = { ...value };
  return (
    Array.isArray(fields.tags) &&
    Array.isArray(fields.eligibilityNotes) &&
    isNullableString(fields.reviewNote) &&
    isNullableString(fields.reviewedBy) &&
    isNullableString(fields.reviewedAt)
  );
}

export function isListResponse(value: unknown): value is ListVolumesResponse {
  return (
    isObject(value) &&
    Array.isArray(value.items) &&
    value.items.every(isVolumeItem) &&
    isNumber(value.totalMatching) &&
    isNullableString(value.nextCursor)
  );
}

export function isStatistics(value: unknown): value is FleetStatistics {
  if (!isObject(value) || !isObject(value.eligibilityCounts)) return false;
  const counts = value.eligibilityCounts;
  return (
    isNumber(value.totalVolumes) &&
    isNumber(value.needsReview) &&
    ['Supported', 'Pending Setup', 'Unsupported'].every((key) => isNumber(counts[key]))
  );
}

function isSampleList(value: unknown, numberFields: string[]): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (sample) =>
        isObject(sample) &&
        isString(sample.at) &&
        numberFields.every((field) => isNumber(sample[field])),
    )
  );
}

export function isFleetHistory(value: unknown): value is FleetUtilizationHistory {
  return (
    isObject(value) &&
    isNumber(value.volumesWithData) &&
    isSampleList(value.samples, ['averageUtilizationPct', 'totalUsedGiB'])
  );
}

export function isVolumeHistory(value: unknown): value is UtilizationSample[] {
  return isSampleList(value, ['utilizationPct', 'usedGiB']);
}

export function isSaveReviewResult(value: unknown): value is SaveReviewResult {
  return isObject(value) && isVolumeInfo(value.volume) && isNumber(value.needsReview);
}
