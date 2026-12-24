// The unsaved note of one volume (FR-26).
import { useCallback } from 'react';
import type { VolumeId } from '../../../shared/domain/types.ts';
import type { VolumeDraft } from '../../contracts/client.ts';
import { useAppDispatch, useAppSelector } from '../store/store.ts';
import { uiSlice } from '../store/uiSlice.ts';

export function useVolumeDraft(id: VolumeId): VolumeDraft {
  const dispatch = useAppDispatch();
  const draft = useAppSelector((state) => state.volumeReviewUI.draftsByVolumeId[id] ?? '');
  const setDraft = useCallback(
    (note: string) => void dispatch(uiSlice.actions.setDraft({ id, note })),
    [dispatch, id],
  );
  return { draft, setDraft };
}
