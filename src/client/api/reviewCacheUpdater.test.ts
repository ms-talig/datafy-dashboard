// FR-5, FR-12, FR-43, NFR-5, IF-13, D3-11.
import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import { makeVolumes } from '../test-mocks/data.ts';
import { MARKER_PATH, sendMarkerRequest } from '../test-mocks/marker.ts';
import { createTestStore } from '../test-mocks/render.tsx';
import { startMockServer } from '../test-mocks/server.ts';
import { api } from './api.ts';

const mock = startMockServer();
const list = api.endpoints.listVolumes.select({ filter: 'all' });
const statistics = api.endpoints.getStatistics.select();
const details = api.endpoints.getVolume.select('vol-0060');
const fleet = api.endpoints.getFleetHistory.select('3h');

/** Two list pages, details, statistics and fleet history, all subscribed. */
async function loadedStore() {
  mock.mockApi(makeVolumes(120));
  const store = createTestStore();
  const args = { filter: 'all' } as const;
  await store.dispatch(api.endpoints.listVolumes.initiate(args));
  await store.dispatch(api.endpoints.listVolumes.initiate(args, { direction: 'forward' }));
  await store.dispatch(api.endpoints.getStatistics.initiate());
  await store.dispatch(api.endpoints.getVolume.initiate('vol-0060'));
  await store.dispatch(api.endpoints.getFleetHistory.initiate('3h'));
  return store;
}

const save = (store: ReturnType<typeof createTestStore>) =>
  act(async () => {
    await store.dispatch(api.endpoints.saveReview.initiate({ id: 'vol-0060', note: ' ok ' }));
  });

describe('review cache update', () => {
  it('updates the row, the details and Needs review from the response', async () => {
    const store = await loadedStore();
    await save(store);
    const state = store.getState();
    const row = list(state).data?.pages[1].items.find((item) => item.id === 'vol-0060');
    expect(row?.reviewed).toBe(true);
    expect(details(state).data).toMatchObject({ reviewed: true, reviewNote: 'ok' });
    expect(statistics(state).data?.needsReview).toBe(119);
  });

  it('changes nothing else and sends no other request', async () => {
    const store = await loadedStore();
    const before = store.getState();
    const sent = mock.requests().length;
    await save(store);
    const after = store.getState();

    const [oldList, newList] = [list(before).data, list(after).data];
    expect(newList?.pageParams).toEqual(oldList?.pageParams);
    expect(newList?.pages[0]).toBe(oldList?.pages[0]);
    expect(newList?.pages[1].items[0]).toBe(oldList?.pages[1].items[0]);
    expect(newList?.pages.flatMap((page) => page.items)).toHaveLength(100);
    expect(statistics(after).data).toEqual({ ...statistics(before).data, needsReview: 119 });
    expect(fleet(after).data).toBe(fleet(before).data);

    await sendMarkerRequest(store);
    expect(mock.requests().slice(sent).map((r) => r.path)).toEqual([
      API_PATHS.volumeReview('vol-0060'),
      MARKER_PATH,
    ]);
    const queries = Object.values(store.getState().api.queries);
    expect(queries.filter((query) => query?.status === 'pending')).toEqual([]);
  });
});
