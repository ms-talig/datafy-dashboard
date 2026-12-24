import type { VolumeId } from '../../../shared/domain/types.ts';
import { useAppSelector } from '../store/store.ts';

/** Null while the drawer is closed, as it is initially (FR-21). */
export function useSelectedVolumeId(): VolumeId | null {
  return useAppSelector((state) => state.volumeReviewUI.selectedVolumeId);
}
