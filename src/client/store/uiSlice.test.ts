// IF-14, FR-7, FR-21, FR-26.
import { describe, expect, it } from 'vitest';
import { uiSlice } from './uiSlice.ts';

const { filterSelected, selectVolume, setDraft, clearDraft } = uiSlice.actions;
const initial = uiSlice.getInitialState();

describe('uiSlice', () => {
  it('starts with All Volumes, a closed drawer and no drafts', () => {
    expect(initial).toEqual({
      selectedFilter: 'all',
      selectedVolumeId: null,
      draftsByVolumeId: {},
    });
  });

  it('selects a filter', () => {
    expect(uiSlice.reducer(initial, filterSelected('Supported')).selectedFilter).toBe('Supported');
  });

  it('opens and closes the drawer through the selected ID', () => {
    const open = uiSlice.reducer(initial, selectVolume('vol-1'));
    expect(open.selectedVolumeId).toBe('vol-1');
    expect(uiSlice.reducer(open, selectVolume(null)).selectedVolumeId).toBeNull();
  });

  it('discards the unsaved note when the drawer closes or another volume opens', () => {
    let state = uiSlice.reducer(initial, selectVolume('vol-1'));
    state = uiSlice.reducer(state, setDraft({ id: 'vol-1', note: 'unsaved' }));
    expect(uiSlice.reducer(state, selectVolume('vol-1')).draftsByVolumeId).toEqual({ 'vol-1': 'unsaved' });
    expect(uiSlice.reducer(state, selectVolume(null)).draftsByVolumeId).toEqual({});
    expect(uiSlice.reducer(state, selectVolume('vol-2')).draftsByVolumeId).toEqual({});
  });

  it('keeps drafts apart by volume and clears only the given one', () => {
    let state = uiSlice.reducer(initial, setDraft({ id: 'vol-1', note: 'first' }));
    state = uiSlice.reducer(state, setDraft({ id: 'vol-2', note: 'second' }));
    expect(state.draftsByVolumeId).toEqual({ 'vol-1': 'first', 'vol-2': 'second' });
    state = uiSlice.reducer(state, clearDraft('vol-1'));
    expect(state.draftsByVolumeId).toEqual({ 'vol-2': 'second' });
  });
});
