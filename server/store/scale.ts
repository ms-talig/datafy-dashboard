// Scale dataset (FR-51): a pure, deterministic function of the Default volumes
// (DATA_MODEL.md section 3).
import type { StoredVolume } from '../../shared/domain/types.ts';

export const SCALE_VOLUME_COUNT = 5000;

export function generateScaleVolumes(source: readonly StoredVolume[]): StoredVolume[] {
  if (source.length === 0) return [];
  return Array.from({ length: SCALE_VOLUME_COUNT }, (_, index) => {
    const volume = structuredClone(source[index % source.length]);
    const suffix = String(index + 1).padStart(5, '0');
    volume.id = `vol-scale-${suffix}`;
    if (volume.name !== null) {
      volume.name = `${volume.name}-${suffix}`;
      for (const tag of volume.tags) {
        if (tag.key === 'Name') tag.value = volume.name;
      }
    }
    return volume;
  });
}
