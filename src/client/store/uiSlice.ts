// Client-only UI state (C-16, D3-6, DATA_MODEL section 4).
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { VolumeFilter, VolumeId } from '../../../shared/domain/types.ts';

export interface VolumeReviewUIState {
  selectedFilter: VolumeFilter;
  selectedVolumeId: VolumeId | null;
  draftsByVolumeId: Partial<Record<VolumeId, string>>;
}

const initialState: VolumeReviewUIState = {
  selectedFilter: 'all',
  selectedVolumeId: null,
  draftsByVolumeId: {},
};

export const uiSlice = createSlice({
  name: 'volumeReviewUI',
  initialState,
  reducers: {
    /** Views change the filter through restartList, which also restarts the list. */
    filterSelected(state, action: PayloadAction<VolumeFilter>) {
      state.selectedFilter = action.payload;
    },
    /** Closing the drawer or opening another volume discards the unsaved note (FR-26). */
    selectVolume(state, action: PayloadAction<VolumeId | null>) {
      if (action.payload !== state.selectedVolumeId) state.draftsByVolumeId = {};
      state.selectedVolumeId = action.payload;
    },
    setDraft(state, action: PayloadAction<{ id: VolumeId; note: string }>) {
      state.draftsByVolumeId[action.payload.id] = action.payload.note;
    },
    clearDraft(state, action: PayloadAction<VolumeId>) {
      delete state.draftsByVolumeId[action.payload];
    },
  },
});
