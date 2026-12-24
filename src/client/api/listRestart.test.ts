// FR-8, FR-17, NFR-4, D6-2, D6-7.
import { act, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import type { VolumeFilter } from '../../../shared/domain/types.ts';
import { useSelectedFilter } from '../hooks/useSelectedFilter.ts';
import { useVolumeList } from '../hooks/useVolumeList.ts';
import { makeVolumes } from '../test-mocks/data.ts';
import { createDeferred } from '../test-mocks/deferred.ts';
import { apiUrl } from '../test-mocks/handlers.ts';
import { sendMarkerRequest } from '../test-mocks/marker.ts';
import { renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { restartList } from './listRestart.ts';

const mock = startMockServer();
const listUrl = apiUrl(API_PATHS.volumes);
const requested = () => mock.requests(API_PATHS.volumes).map((r) => r.params.filter);

function renderList({ strict = false } = {}) {
  const statuses: string[] = [];
  const rendered = renderWithStore(
    () => {
      const filter = useSelectedFilter();
      const list = useVolumeList(filter);
      statuses.push(list.status);
      return { filter, list };
    },
    { strict },
  );
  const rows = () => {
    const { list } = rendered.result.current;
    return list.status === 'ready' ? list.data.rows : undefined;
  };
  const setFilter = (...filters: VolumeFilter[]) =>
    act(() => filters.forEach((filter) => void rendered.store.dispatch(restartList(filter))));
  const cachedLists = () =>
    Object.keys(rendered.store.getState().api.queries).filter((k) => k.startsWith('listVolumes'));
  const ready = () => waitFor(() => expect(rendered.result.current.list.status).toBe('ready'));
  return { ...rendered, statuses, rows, setFilter, cachedLists, ready };
}

/** Holds list requests until released; collects their abort signals. */
function holdListRequests() {
  const response = createDeferred();
  const signals: AbortSignal[] = [];
  server.use(
    http.get(listUrl, async ({ request }) => {
      signals.push(request.signal);
      await response.promise;
    }),
  );
  return { release: response.resolve, signals };
}

describe('filter change', () => {
  it.each([false, true])(
    'sends exactly one first-page request per change (StrictMode: %s)',
    async (strict) => {
      mock.mockApi(makeVolumes(12));
      const list = renderList({ strict });
      await list.ready();
      list.setFilter('Supported');
      await waitFor(() => expect(list.rows()).toHaveLength(4));
      list.setFilter('all');
      await waitFor(() => expect(list.rows()).toHaveLength(12));

      expect(requested()).toEqual(['all', 'supported', 'all']);
      expect(mock.requests(API_PATHS.volumes).every((r) => !('cursor' in r.params))).toBe(true);
      expect(list.cachedLists()).toEqual(['listVolumes({"filter":"all"})']);
    },
  );

  it('leaves no subscription behind when the list unmounts', async () => {
    mock.mockApi();
    const list = renderList();
    await list.ready();
    list.setFilter('Supported');
    await list.ready();
    list.unmount();
    await waitFor(() => expect(list.cachedLists()).toEqual([]));
  });

  it('drops the old pages before the new request and restarts on return', async () => {
    mock.mockApi(makeVolumes(120));
    const list = renderList();
    await list.ready();
    act(() => {
      const { list: state } = list.result.current;
      if (state.status === 'ready') state.data.loadMore();
    });
    await waitFor(() => expect(list.rows()).toHaveLength(100));

    list.setFilter('Supported');
    expect(list.cachedLists()).not.toContain('listVolumes({"filter":"all"})');
    await waitFor(() => expect(list.rows()).toHaveLength(40));
    const held = holdListRequests();
    list.setFilter('all');
    expect(list.result.current.list.status).toBe('loading');
    held.release();
    await waitFor(() => expect(list.rows()).toHaveLength(50));
  });

  it('aborts the superseded request without ever showing an error', async () => {
    mock.mockApi();
    const held = holdListRequests();
    const list = renderList();
    await waitFor(() => expect(held.signals).toHaveLength(1));
    list.setFilter('Supported');
    await waitFor(() => expect(held.signals).toHaveLength(2));
    expect(held.signals[0].aborted).toBe(true);
    held.release();
    await waitFor(() => expect(list.rows()).toHaveLength(4));
    expect(list.statuses).not.toContain('error');
  });

  it('restarts after A, B, A in one batch', async () => {
    mock.mockApi();
    const list = renderList();
    await list.ready();
    list.setFilter('Supported', 'all');
    await waitFor(() => expect(requested()).toEqual(['all', 'all']));
    await list.ready();
    expect(list.rows()).toHaveLength(12);
    expect(list.statuses).not.toContain('error');
  });

  it('restarts after A, B, A in one batch while the first request still runs', async () => {
    mock.mockApi();
    const held = holdListRequests();
    const list = renderList();
    await waitFor(() => expect(held.signals).toHaveLength(1));
    list.setFilter('Supported', 'all');
    await waitFor(() => expect(held.signals).toHaveLength(2));
    held.release();
    await list.ready();
    expect(held.signals[0].aborted).toBe(true);
    expect(list.statuses).not.toContain('error');
  });

  it('restarts after A, B, A straight after mount, before any state was rendered', async () => {
    mock.mockApi();
    const list = renderList();
    list.setFilter('Supported', 'all');
    await list.ready();
    expect(list.rows()).toHaveLength(12);
    expect(list.statuses).not.toContain('error');
  });

  it('does nothing for the current filter', async () => {
    mock.mockApi();
    const list = renderList();
    await list.ready();
    list.setFilter('all');
    expect(list.rows()).toHaveLength(12);
    await sendMarkerRequest(list.store);
    expect(requested()).toEqual(['all']);
  });
});
