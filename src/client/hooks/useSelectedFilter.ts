import type { VolumeFilter } from '../../../shared/domain/types.ts';
import { useAppSelector } from '../store/store.ts';

export function useSelectedFilter(): VolumeFilter {
  return useAppSelector((state) => state.volumeReviewUI.selectedFilter);
}
