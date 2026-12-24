// Dataset stores (C-19): the only authoritative copy of the volumes (D4-3, D4-4).
import type {
  Dataset,
  DatasetStore,
  ISODateTime,
  StoredVolume,
} from '../../shared/domain/types.ts';
import { generateScaleVolumes } from './scale.ts';

export interface DatasetRepository {
  get(dataset: Dataset): DatasetStore;
  /** View for the `empty` scenario; never stored. */
  empty(): DatasetStore;
}

/** The latest sample time across all histories, or null without samples (D4-5). */
export function referenceTime(volumes: Iterable<StoredVolume>): ISODateTime | null {
  let latest: ISODateTime | null = null;
  let latestMs = -Infinity;
  for (const volume of volumes) {
    for (const { at } of volume.utilizationHistory) {
      const ms = Date.parse(at);
      if (ms > latestMs) {
        latest = at;
        latestMs = ms;
      }
    }
  }
  return latest;
}

/**
 * Builds a store in the given order (FR-9). The store takes ownership of the
 * volumes, so callers pass objects that nothing else holds.
 */
function createStore(owned: StoredVolume[]): DatasetStore {
  const volumes = new Map(owned.map((volume) => [volume.id, volume]));
  return { volumes, referenceTime: referenceTime(owned) };
}

export function createRepository(defaultVolumes: readonly StoredVolume[]): DatasetRepository {
  const stores: Record<Dataset, DatasetStore> = {
    default: createStore(structuredClone([...defaultVolumes])),
    scale: createStore(generateScaleVolumes(defaultVolumes)),
  };

  return {
    get: (dataset) => stores[dataset],
    empty: () => createStore([]),
  };
}
