// FR-21 to FR-23, FR-33 to FR-36, FR-46, NFR-4, D6-5.
import { act, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { describe, expect, it } from 'vitest';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import type { TimeRange } from '../../../shared/domain/types.ts';
import { apiError, apiUrl } from '../test-mocks/handlers.ts';
import { MARKER_PATH, sendMarkerRequest } from '../test-mocks/marker.ts';
import { createTestStore, renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { useSelectedFilter } from './useSelectedFilter.ts';
import { useSelectedVolumeId } from './useSelectedVolumeId.ts';
import { useVolume } from './useVolume.ts';
import { useVolumeHistory } from './useVolumeHistory.ts';
import { useVolumeReviewActions } from './useVolumeReviewActions.ts';

const mock = startMockServer();
const paths = () => mock.requests().map((r) => r.path);

describe('selection and actions', () => {
  it('starts closed, selects and closes, with stable action references', () => {
    const { result } = renderWithStore(() => ({
      id: useSelectedVolumeId(),
      filter: useSelectedFilter(),
      actions: useVolumeReviewActions(),
    }));
    const { actions } = result.current;
    const { setFilter, selectVolume } = actions;
    expect(result.current.id).toBeNull();

    act(() => actions.selectVolume('vol-0001'));
    expect(result.current.id).toBe('vol-0001');
    act(() => actions.setFilter('Supported'));
    expect(result.current.filter).toBe('Supported');
    act(() => actions.selectVolume(null));
    expect(result.current.id).toBeNull();

    expect(result.current.actions).toBe(actions);
    expect(result.current.actions.setFilter).toBe(setFilter);
    expect(result.current.actions.selectVolume).toBe(selectVolume);
  });
});

describe('volume details and history', () => {
  it('never returns the previous volume as ready, and reuses a cached one', async () => {
    mock.mockApi();
    const { result, rerender, store } = renderWithStore((id: string) => useVolume(id), {
      initialProps: 'vol-0001',
    });
    await waitFor(() => expect(result.current).toMatchObject({ data: { id: 'vol-0001' } }));
    rerender('vol-0002');
    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current).toMatchObject({ data: { id: 'vol-0002' } }));
    rerender('vol-0001');
    expect(result.current).toMatchObject({ data: { id: 'vol-0001' } });
    await sendMarkerRequest(store);
    expect(paths()).toEqual([
      API_PATHS.volume('vol-0001'),
      API_PATHS.volume('vol-0002'),
      MARKER_PATH,
    ]);
  });

  it('reuses details after the drawer closed and reopened', async () => {
    mock.mockApi();
    const store = createTestStore();
    const first = renderWithStore(() => useVolume('vol-0001'), { store });
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    first.unmount();
    const second = renderWithStore(() => useVolume('vol-0001'), { store });
    expect(second.result.current.status).toBe('ready');
    await sendMarkerRequest(store);
    expect(paths()).toEqual([API_PATHS.volume('vol-0001'), MARKER_PATH]);
  });

  it('caches history by volume and range', async () => {
    mock.mockApi();
    const { result, rerender, store } = renderWithStore(
      ({ id, range }: { id: string; range: TimeRange }) => useVolumeHistory(id, range),
      { initialProps: { id: 'vol-0001', range: '3h' } },
    );
    await waitFor(() => expect(result.current.status).toBe('ready'));
    for (const args of [
      { id: 'vol-0001', range: '24h' },
      { id: 'vol-0002', range: '24h' },
    ] as const) {
      rerender(args);
      expect(result.current).toEqual({ status: 'loading' });
      await waitFor(() => expect(result.current.status).toBe('ready'));
    }
    rerender({ id: 'vol-0001', range: '3h' });
    expect(result.current.status).toBe('ready');
    await sendMarkerRequest(store);
    expect(mock.requests().map((r) => [r.path, r.params.range])).toEqual([
      [API_PATHS.volumeHistory('vol-0001'), '3h'],
      [API_PATHS.volumeHistory('vol-0001'), '24h'],
      [API_PATHS.volumeHistory('vol-0002'), '24h'],
      [MARKER_PATH, '3h'],
    ]);
  });

  it('shows the server error of one volume with a retry that goes to loading', async () => {
    mock.mockApi();
    server.use(
      http.get(
        apiUrl(API_PATHS.volume('vol-0001')),
        () => apiError(500, 'SERVER_ERROR', 'Details failed.'),
        { once: true },
      ),
    );
    const statuses: string[] = [];
    const { result } = renderWithStore(() => {
      const state = useVolume('vol-0001');
      statuses.push(state.status);
      return state;
    });
    await waitFor(() => expect(result.current.status).toBe('error'));
    expect(result.current).toMatchObject({ error: { message: 'Details failed.' } });
    statuses.length = 0;
    act(() => {
      if (result.current.status === 'error') result.current.retry();
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(statuses).not.toContain('error');
  });
});
