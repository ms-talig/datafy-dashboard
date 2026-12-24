// IF-1, IF-12, FR-66, D6-5.
import { describe, expect, it } from 'vitest';
import { createAppStore } from './store.ts';
import { uiSlice } from './uiSlice.ts';

const context = { dataset: 'default', scenario: 'normal' } as const;

describe('createAppStore', () => {
  it('holds only the UI slice and the API cache', () => {
    expect(Object.keys(createAppStore(context).getState())).toEqual(['volumeReviewUI', 'api']);
  });

  it('gives every store its own state and context', () => {
    const first = createAppStore(context);
    const second = createAppStore({ dataset: 'scale', scenario: 'normal' });
    first.dispatch(uiSlice.actions.setDraft({ id: 'vol-1', note: 'note' }));
    expect(second.getState().volumeReviewUI.draftsByVolumeId).toEqual({});
    const read = (store: typeof first) => store.dispatch((_d, _g, extra) => extra);
    expect(read(first).request.dataset).toBe('default');
    expect(read(second).request.dataset).toBe('scale');
  });

  it('never refetches on focus or reconnect', () => {
    const { config } = createAppStore(context).getState().api;
    expect(config).toMatchObject({ refetchOnFocus: false, refetchOnReconnect: false });
  });
});
