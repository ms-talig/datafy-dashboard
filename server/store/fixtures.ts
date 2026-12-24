// Loads and validates the Default dataset fixture (FR-49, NFR-15). The file is
// external input, so every field is checked before it reaches a store.
import { readFile } from 'node:fs/promises';
import type { StoredVolume } from '../../shared/domain/types.ts';
import { validateNote } from '../../shared/domain/validation.ts';

export class FixtureError extends Error {
  override name = 'FixtureError';
}

type Check = (value: unknown) => boolean;
type Shape = Record<string, Check>;

const isString: Check = (value) => typeof value === 'string';
const isNonEmptyString: Check = (value) => typeof value === 'string' && value.length > 0;
const isNumber: Check = (value) => Number.isFinite(value);
const isBoolean: Check = (value) => typeof value === 'boolean';
const isDateTime: Check = (value) =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T.*Z$/.test(value) && !Number.isNaN(Date.parse(value));
const oneOf =
  (...allowed: string[]): Check =>
  (value) =>
    typeof value === 'string' && allowed.includes(value);
const nullable =
  (check: Check): Check =>
  (value) =>
    value === null || check(value);
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const SAMPLE_SHAPE: Shape = { at: isDateTime, utilizationPct: isNumber, usedGiB: isNumber };
const NOTE_SHAPE: Shape = { title: isString, detail: isString };
const TAG_SHAPE: Shape = { key: isString, value: isString };

const matches = (shape: Shape, value: unknown): boolean =>
  isObject(value) && Object.entries(shape).every(([field, check]) => check(value[field]));
const listOf =
  (shape: Shape): Check =>
  (value) =>
    Array.isArray(value) && value.every((item) => matches(shape, item));

const VOLUME_SHAPE: Record<keyof StoredVolume, Check> = {
  id: isNonEmptyString,
  name: nullable(isString),
  instanceId: nullable(isString),
  region: isString,
  volumeType: oneOf('gp2', 'gp3', 'io2'),
  state: oneOf('available', 'in-use'),
  lastAttached: nullable(isDateTime),
  currentSizeGiB: isNumber,
  originalSizeGiB: isNumber,
  usedGiB: nullable(isNumber),
  utilizationPct: nullable(isNumber),
  iops: isNumber,
  throughputMiBps: isNumber,
  cluster: nullable(isString),
  nodeGroup: nullable(isString),
  eligibility: oneOf('Supported', 'Pending Setup', 'Unsupported'),
  autoscaleStatus: oneOf(
    'No AutoScaler',
    'Boot Volume',
    'Instance Stopped',
    'Unattached',
    'Unsupported Volume Size',
  ),
  eligibilityNotes: listOf(NOTE_SHAPE),
  tags: listOf(TAG_SHAPE),
  reviewed: isBoolean,
  reviewNote: nullable(isString),
  reviewedBy: nullable(isString),
  reviewedAt: nullable(isDateTime),
  utilizationHistory: listOf(SAMPLE_SHAPE),
};

/** Review fields are all null when unreviewed and all set when reviewed (D4-2). */
function hasValidReview(volume: StoredVolume): boolean {
  const { reviewed, reviewNote, reviewedBy, reviewedAt } = volume;
  if (!reviewed) return reviewNote === null && reviewedBy === null && reviewedAt === null;
  const note = validateNote(reviewNote);
  return note.valid && note.note === reviewNote && reviewedBy !== null && reviewedAt !== null;
}

function isAscending(history: StoredVolume['utilizationHistory']): boolean {
  return history.every(
    (sample, index) => index === 0 || Date.parse(history[index - 1].at) < Date.parse(sample.at),
  );
}

/** Returns the parsed data as volumes, or throws a FixtureError naming the first problem. */
export function parseVolumes(data: unknown): StoredVolume[] {
  if (!Array.isArray(data) || data.length === 0) {
    throw new FixtureError('expected a non-empty array of volumes');
  }
  const ids = new Set<string>();
  return data.map((item: unknown, index) => {
    const fail = (problem: string) => new FixtureError(`volume at index ${index}: ${problem}`);
    if (!isObject(item)) throw fail('not an object');
    for (const [field, check] of Object.entries(VOLUME_SHAPE)) {
      if (!check(item[field])) throw fail(`invalid or missing field "${field}"`);
    }
    // Every field of StoredVolume was checked above.
    const volume = item as unknown as StoredVolume;
    if (ids.has(volume.id)) throw fail('duplicate id');
    ids.add(volume.id);
    if (!hasValidReview(volume)) throw fail('inconsistent review fields');
    if (!isAscending(volume.utilizationHistory)) {
      throw fail('utilizationHistory is not strictly ascending by "at"');
    }
    return volume;
  });
}

export async function loadFixtures(path: string): Promise<StoredVolume[]> {
  try {
    return parseVolumes(JSON.parse(await readFile(path, 'utf8')));
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new FixtureError(`Cannot load the volume fixture "${path}": ${reason}`, { cause: error });
  }
}
