// IF-4, FR-10, FR-16, FR-18 to FR-20, NFR-3, A5-7.
import { act, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import type { LoadState, VolumeListView } from '../../contracts/client.ts';
import { makeVolumes } from '../test-mocks/data.ts';
import { createDeferred } from '../test-mocks/deferred.ts';
import { apiError, apiUrl } from '../test-mocks/handlers.ts';
import { sendMarkerRequest } from '../test-mocks/marker.ts';
import { renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { useVolumeList } from './useVolumeList.ts';

const mock = startMockServer();
const listUrl = apiUrl(API_PATHS.volumes);
const listRequests = () => mock.requests(API_PATHS.volumes);

function view(state: LoadState<VolumeListView>): VolumeListView {
  if (state.status !== 'ready') throw new Error(`not ready: ${state.status}`);
  return state.data;
}

async function renderList(count: number) {
  mock.mockApi(makeVolumes(count));
  const rendered = renderWithStore(() => useVolumeList('all'));
  await waitFor(() => expect(rendered.result.current.status).toBe('ready'));
  return { ...rendered, list: () => view(rendered.result.current) };
}

const failNextPage = (status: number, code: 'SERVER_ERROR' | 'INVALID_REQUEST') =>
  server.use(
    http.get(listUrl, ({ request }) => {
      if (!new URL(request.url).searchParams.has('cursor')) return undefined;
      return apiError(status, code, 'Page failed.');
    }),
  );

describe('useVolumeList', () => {
  it('asks for 50 rows without a cursor and reports the total', async () => {
    const { list } = await renderList(120);
    expect(list()).toMatchObject({ totalMatching: 120, hasMore: true, nextPageState: 'idle' });
    expect(list().rows).toHaveLength(50);
    expect(listRequests()[0].params).toEqual({
      dataset: 'default',
      scenario: 'normal',
      filter: 'all',
      limit: '50',
    });
  });

  it('appends pages with the next cursor, in order, and stops at null', async () => {
    const { list, store } = await renderList(120);
    act(() => list().loadMore());
    await waitFor(() => expect(list().rows).toHaveLength(100));
    act(() => list().loadMore());
    await waitFor(() => expect(list().rows).toHaveLength(120));
    expect(list().hasMore).toBe(false);
    act(() => list().loadMore());

    await sendMarkerRequest(store);
    expect(listRequests().map((r) => r.params.cursor)).toEqual([
      undefined,
      'after:vol-0050',
      'after:vol-0100',
    ]);
    expect(new Set(list().rows.map((row) => row.id)).size).toBe(120);
  });

  it('never requests the same page twice at the same time', async () => {
    const { list } = await renderList(120);
    const response = createDeferred();
    // Returning nothing passes the held request on to the mock API.
    server.use(http.get(listUrl, async () => void (await response.promise)));
    act(() => {
      list().loadMore();
      list().loadMore();
    });
    await waitFor(() => expect(list().nextPageState).toBe('loading'));
    act(() => list().loadMore());
    response.resolve();
    await waitFor(() => expect(list().rows).toHaveLength(100));
    expect(listRequests()).toHaveLength(2);
  });

  it('keeps the rows after a failed page and retries the same cursor', async () => {
    const { list, store } = await renderList(120);
    failNextPage(500, 'SERVER_ERROR');
    act(() => list().loadMore());
    await waitFor(() => expect(list().nextPageState).toBe('error'));
    expect(list().rows).toHaveLength(50);
    act(() => list().loadMore());
    await sendMarkerRequest(store);
    expect(listRequests()).toHaveLength(2);

    server.resetHandlers();
    mock.mockApi(makeVolumes(120));
    act(() => list().retryMore());
    await waitFor(() => expect(list().rows).toHaveLength(100));
    expect(list().nextPageState).toBe('idle');
    expect(listRequests().slice(1).map((r) => r.params.cursor)).toEqual([
      'after:vol-0050',
      'after:vol-0050',
    ]);
  });

  it('shows a rejected cursor as an incremental error without restarting', async () => {
    const { list, store } = await renderList(120);
    failNextPage(400, 'INVALID_REQUEST');
    act(() => list().loadMore());
    await waitFor(() => expect(list().nextPageState).toBe('error'));
    expect(list().rows).toHaveLength(50);
    await sendMarkerRequest(store);
    expect(listRequests()).toHaveLength(2);
  });

  it('shows a first-page error with a retry', async () => {
    mock.mockApi();
    server.use(
      http.get(listUrl, () => apiError(500, 'SERVER_ERROR', 'List failed.'), { once: true }),
    );
    const { result } = renderWithStore(() => useVolumeList('all'));
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current).toMatchObject({ error: { message: 'List failed.' } });

    act(() => {
      if (result.current.status === 'error') result.current.retry();
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(listRequests()).toHaveLength(2);
  });
});
