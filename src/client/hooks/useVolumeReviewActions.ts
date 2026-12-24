// The table and drawer actions (IF-14), with references stable across renders.
import { useMemo } from 'react';
import type { UIActions } from '../../contracts/client.ts';
import { restartList } from '../api/listRestart.ts';
import { useAppDispatch } from '../store/store.ts';
import { uiSlice } from '../store/uiSlice.ts';

export function useVolumeReviewActions(): Pick<UIActions, 'setFilter' | 'selectVolume'> {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      setFilter: (filter) => void dispatch(restartList(filter)),
      selectVolume: (id) => void dispatch(uiSlice.actions.selectVolume(id)),
    }),
    [dispatch],
  );
}
