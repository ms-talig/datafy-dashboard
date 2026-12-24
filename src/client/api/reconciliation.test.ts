// FR-43, NFR-4, NFR-5, FR-66, D6-6.
import { act, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import { makeVolumes } from '../test-mocks/data.ts';
import { createDeferred } from '../test-mocks/deferred.ts';
import { apiUrl, BASE_URL, toInfo } from '../test-mocks/handlers.ts';
import { createTestStore, renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { useReviewSubmission } from '../hooks/useReviewSubmission.ts';
import { uiSlice } from '../store/uiSlice.ts';
import { api } from './api.ts';
import { restartList } from './listRestart.ts';

const mock = startMockServer();
type Store = ReturnType<typeof createTestStore>;

const ID = 'vol-0001';
const args = { filter: 'all' } as const;
const list = api.endpoints.listVolumes.select(args);
const statistics = api.endpoints.getStatistics.select();
const details = api.endpoints.getVolume.select(ID);

const loadList = (store: Store) => store.dispatch(api.endpoints.listVolumes.initiate(args));
const loadNext = (store: Store) =>
  store.dispatch(api.endpoints.listVolumes.initiate(args, { direction: 'forward' }));
const loadStatistics = (store: Store) =>
  store.dispatch(api.endpoints.getStatistics.initiate(undefined, { forceRefetch: true }));
const loadDetails = (store: Store) =>
  store.dispatch(api.endpoints.getVolume.initiate(ID, { forceRefetch: true }));
const save = (store: Store) =>
  store.dispatch(api.endpoints.saveReview.initiate({ id: ID, note: 'ok' })).unwrap();

const row = (store: Store) =>
  list(store.getState()).data?.pages[0].items.find((item) => item.id === ID);

/**
 * Makes the next read of a URL answer with what the server holds now, but only
 * once released: a response that left the server before a later save.
 */
function holdStale(url: string, read: (requestUrl: string) => object) {
  const response = createDeferred();
  const taken = createDeferred();
  server.use(
    http.get(
      url,
      async ({ request }) => {
        const body = structuredClone(read(request.url));
        taken.resolve();
        await response.promise;
        return HttpResponse.json(body);
      },
      { once: true },
    ),
  );
  return { release: response.resolve, taken: taken.promise };
}

function setup() {
  const volumes = makeVolumes(120);
  const mockApi = mock.mockApi(volumes);
  const info = () => toInfo(mockApi.db.volumes[0]);
  return { ...mockApi, info, store: createTestStore() };
}

describe('reads that started before a save', () => {
  it('keeps the review in a first list page', async () => {
    const { store, listPage } = setup();
    const held = holdStale(apiUrl(API_PATHS.volumes), listPage);
    const read = loadList(store);
    await held.taken;
    await save(store);
    held.release();
    await read;
    expect(row(store)?.reviewed).toBe(true);
  });

  it('keeps the review of a loaded row while the next page is in flight', async () => {
    const { store, listPage } = setup();
    await loadList(store);
    const held = holdStale(apiUrl(API_PATHS.volumes), listPage);
    const read = loadNext(store);
    await held.taken;
    await save(store);
    expect(row(store)?.reviewed).toBe(true);
    held.release();
    await read;
    expect(list(store.getState()).data?.pages).toHaveLength(2);
    expect(row(store)?.reviewed).toBe(true);
  });

  it('keeps the review when the filter changes during the save', async () => {
    const { store, listPage } = setup();
    const response = createDeferred();
    server.use(
      http.post(`${BASE_URL}/api/volumes/:id/review`, async () => void (await response.promise)),
    );
    const saving = save(store);
    const held = holdStale(apiUrl(API_PATHS.volumes), listPage);
    store.dispatch(restartList('Supported'));
    const read = store.dispatch(api.endpoints.listVolumes.initiate({ filter: 'Supported' }));
    await held.taken;
    response.resolve();
    await saving;
    held.release();
    await read;
    const rows = api.endpoints.listVolumes.select({ filter: 'Supported' })(store.getState());
    expect(rows.data?.pages[0].items[0]).toMatchObject({ id: ID, reviewed: true });
  });

  it('keeps the review in the details', async () => {
    const { store, info } = setup();
    const held = holdStale(`${BASE_URL}/api/volumes/:id`, info);
    const read = loadDetails(store);
    await held.taken;
    await save(store);
    held.release();
    await read;
    expect(details(store.getState()).data).toMatchObject({
      reviewed: true,
      reviewNote: 'ok',
      reviewedBy: 'analyst',
      reviewedAt: expect.any(String),
    });
  });

  it('keeps Needs review and takes the other counts from the response', async () => {
    const { store, statistics: current } = setup();
    const held = holdStale(apiUrl(API_PATHS.fleetStatistics), () => ({
      ...current(),
      totalVolumes: 121,
    }));
    const read = loadStatistics(store);
    await held.taken;
    await save(store);
    held.release();
    await read;
    expect(statistics(store.getState()).data).toMatchObject({
      totalVolumes: 121,
      needsReview: 119,
    });
  });
});

describe('scope of the reconciliation', () => {
  it('uses the response of a read that started after the save', async () => {
    const { store, db } = setup();
    await save(store);
    db.volumes[1] = { ...db.volumes[1], reviewed: true };
    await loadStatistics(store);
    expect(statistics(store.getState()).data?.needsReview).toBe(118);
  });

  it('does not reach another store', async () => {
    const { store, db } = setup();
    const original = db.volumes;
    await save(store);
    db.volumes = original;
    const other = createTestStore();
    await loadList(other);
    await loadStatistics(other);
    expect(row(other)?.reviewed).toBe(false);
    expect(statistics(other.getState()).data?.needsReview).toBe(120);
  });

  it('clears the draft only after the cache holds the review', async () => {
    const { store } = setup();
    await loadList(store);
    await loadStatistics(store);
    const { result } = renderWithStore(() => useReviewSubmission(ID), { store });
    store.dispatch(uiSlice.actions.setDraft({ id: ID, note: 'ok' }));
    const seenAtClear: unknown[] = [];
    const unsubscribe = store.subscribe(() => {
      if (ID in store.getState().volumeReviewUI.draftsByVolumeId) return;
      const needsReview = statistics(store.getState()).data?.needsReview;
      seenAtClear.push({ reviewed: row(store)?.reviewed, needsReview });
    });
    act(() => result.current.submit('ok'));
    await waitFor(() => expect(seenAtClear.length).toBeGreaterThan(0));
    unsubscribe();
    expect(seenAtClear[0]).toEqual({ reviewed: true, needsReview: 119 });
  });

  it('records nothing for a failed save', async () => {
    const { store } = setup();
    server.use(
      http.post(`${BASE_URL}/api/volumes/:id/review`, () =>
        HttpResponse.json({ code: 'SERVER_ERROR', message: 'x' }, { status: 500 }),
      ),
    );
    await expect(save(store)).rejects.toMatchObject({ code: 'SERVER_ERROR' });
    await loadList(store);
    expect(row(store)?.reviewed).toBe(false);
  });
});
