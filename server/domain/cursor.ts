// Keyset cursor of the volume list (IF-11, A5-6). Opaque to the client.
import type {
  Dataset,
  DatasetStore,
  StoredVolume,
  VolumeFilter,
  VolumeId,
} from '../../shared/domain/types.ts';
import { DomainError } from './errors.ts';

export interface CursorPayload {
  v: 1;
  dataset: Dataset;
  filter: VolumeFilter;
  /** Last volume ID returned on the previous page. */
  afterId: VolumeId;
}

export const matchesFilter = (volume: StoredVolume, filter: VolumeFilter): boolean =>
  filter === 'all' || volume.eligibility === filter;

export function encodeCursor(payload: CursorPayload): string {
  return Buffer.from(JSON.stringify(payload)).toString('base64url');
}

function parse(raw: string): Partial<Record<keyof CursorPayload, unknown>> {
  try {
    const value: unknown = JSON.parse(Buffer.from(raw, 'base64url').toString('utf8'));
    return typeof value === 'object' && value !== null ? value : {};
  } catch {
    // Not JSON: rejected below like any other malformed cursor.
    return {};
  }
}

/** Returns the payload, or throws INVALID_REQUEST unless it fits this request and store. */
export function decodeCursor(
  raw: string,
  expected: { dataset: Dataset; filter: VolumeFilter; store: DatasetStore },
): CursorPayload {
  const { v, dataset, filter, afterId } = parse(raw);
  if (
    v === 1 &&
    dataset === expected.dataset &&
    filter === expected.filter &&
    typeof afterId === 'string'
  ) {
    const last = expected.store.volumes.get(afterId);
    if (last && matchesFilter(last, expected.filter)) {
      return { v, dataset: expected.dataset, filter: expected.filter, afterId };
    }
  }
  throw new DomainError('INVALID_REQUEST', 'Invalid "cursor" parameter.');
}
