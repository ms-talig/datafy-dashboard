// Submitting the review of one volume (IF-15, FR-44, FR-45).
import { useCallback } from 'react';
import type { VolumeId } from '../../../shared/domain/types.ts';
import type { ReviewSubmission } from '../../contracts/client.ts';
import { api, SAVE_REVIEW_KEY } from '../api/api.ts';
import { useAppDispatch, useAppSelector, useStoreContext, type AppThunk } from '../store/store.ts';
import { uiSlice } from '../store/uiSlice.ts';
import { asClientError } from './loadState.ts';

/** Ignored while any save is pending. The draft is kept unless the save succeeds. */
const submitReview =
  (id: VolumeId, note: string): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    // Read from the store, so a repeated click cannot act on a stale render.
    if (getState().api.mutations[SAVE_REVIEW_KEY]?.status === 'pending') return;
    const save = api.endpoints.saveReview.initiate(
      { id, note },
      { fixedCacheKey: SAVE_REVIEW_KEY },
    );
    const result = await dispatch(save);
    if (!result.error) dispatch(uiSlice.actions.clearDraft(id));
  };

export function useReviewSubmission(id: VolumeId): ReviewSubmission {
  const dispatch = useAppDispatch();
  const context = useStoreContext();
  const [, mutation] = api.useSaveReviewMutation({ fixedCacheKey: SAVE_REVIEW_KEY });
  const isForThisVolume = useAppSelector(() => context.submittedVolumeId === id);
  const submit = useCallback(
    (note: string) => void dispatch(submitReview(id, note)),
    [dispatch, id],
  );

  return {
    isSaving: isForThisVolume && mutation.isLoading,
    error: isForThisVolume && mutation.isError ? asClientError(mutation.error) : null,
    submit,
  };
}
