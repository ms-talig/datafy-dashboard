// Whether a save is pending and for which volume, for the save lock (FR-44).
import type { ReviewSaveStatus } from '../../contracts/client.ts';
import { api, SAVE_REVIEW_KEY } from '../api/api.ts';
import { useAppSelector, useStoreContext } from '../store/store.ts';

export function useReviewSaveStatus(): ReviewSaveStatus {
  const context = useStoreContext();
  const [, { isLoading }] = api.useSaveReviewMutation({ fixedCacheKey: SAVE_REVIEW_KEY });
  const submittedId = useAppSelector(() => context.submittedVolumeId);

  return { isSaving: isLoading, savingVolumeId: isLoading ? submittedId : null };
}
