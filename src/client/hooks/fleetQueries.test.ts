// FR-3 to FR-5, FR-7, FR-28 to FR-32, FR-46, NFR-4, D6-5.
import { act, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_PATHS, CLIENT_TIMEOUT_MS } from '../../../shared/api/contracts.ts';
import type { TimeRange } from '../../../shared/domain/types.ts';
import { api } from '../api/api.ts';
import { restartList } from '../api/listRestart.ts';
import { apiError, apiUrl } from '../test-mocks/handlers.ts';
import { MARKER_PATH, sendMarkerRequest } from '../test-mocks/marker.ts';
import { createTestStore, renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { useFleetHistory } from './useFleetHistory.ts';
import { useStatistics } from './useStatistics.ts';

const mock = startMockServer();
afterEach(() => vi.useRealTimers());
const historyUrl = apiUrl(API_PATHS.fleetHistory);
const paths = () => mock.requests().map((r) => r.path);

const renderHistory = () =>
  renderWithStore((range: TimeRange) => useFleetHistory(range), { initialProps: '3h' });

describe('fleet queries', () => {
  it('loads statistics once, whatever the table filter does', async () => {
    mock.mockApi();
    const { result, store } = renderWithStore(() => useStatistics());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => void store.dispatch(restartList('Supported')));
    expect(result.current).toMatchObject({ data: { totalVolumes: 12, needsReview: 12 } });
    await sendMarkerRequest(store);
    expect(paths()).toEqual([API_PATHS.fleetStatistics, MARKER_PATH]);
  });

  it('never refetches on focus or reconnect', async () => {
    mock.mockApi();
    const { result, store } = renderWithStore(() => useStatistics());
    await waitFor(() => expect(result.current.status).toBe('ready'));
    act(() => {
      store.dispatch(api.internalActions.onFocus());
      store.dispatch(api.internalActions.onOnline());
    });
    expect(result.current.status).toBe('ready');
    await sendMarkerRequest(store);
    expect(paths()).toEqual([API_PATHS.fleetStatistics, MARKER_PATH]);
  });

  it('gives each range its own states, never showing the other range', async () => {
    mock.mockApi();
    const { result, rerender } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('ready'));

    server.use(
      http.get(historyUrl, () => apiError(500, 'SERVER_ERROR', 'Range failed.'), { once: true }),
    );
    rerender('24h');
    expect(result.current).toEqual({ status: 'loading' });
    await waitFor(() => expect(result.current.status).toBe('error'));

    rerender('3h');
    expect(result.current).toMatchObject({ data: { samples: [{ totalUsedGiB: 40 }] } });
    rerender('24h');
    await waitFor(() =>
      expect(result.current).toMatchObject({ data: { samples: [{ totalUsedGiB: 80 }] } }),
    );
  });

  it('retries a failed range', async () => {
    mock.mockApi();
    server.use(
      http.get(historyUrl, () => apiError(500, 'SERVER_ERROR', 'Range failed.'), { once: true }),
    );
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.status).toBe('error'));
    act(() => {
      if (result.current.status === 'error') result.current.retry();
    });
    await waitFor(() => expect(result.current.status).toBe('ready'));
    expect(paths()).toHaveLength(2);
  });

  it('ends a request that reaches the client timeout as TIMEOUT_ERROR with retry', async () => {
    vi.useFakeTimers();
    server.use(http.get(historyUrl, () => new Promise<never>(() => {})));
    const { result } = renderHistory();
    await act(() => vi.advanceTimersByTimeAsync(CLIENT_TIMEOUT_MS));
    // Flushes the store notification, which RTK batches on a timer.
    await act(() => vi.runOnlyPendingTimersAsync());
    expect(result.current).toMatchObject({
      error: { code: 'TIMEOUT_ERROR' },
      retry: expect.any(Function),
    });
  });

  it('keeps statistics for a later subscriber', async () => {
    mock.mockApi();
    const store = createTestStore();
    const first = renderWithStore(() => useStatistics(), { store });
    await waitFor(() => expect(first.result.current.status).toBe('ready'));
    first.unmount();
    const second = renderWithStore(() => useStatistics(), { store });
    expect(second.result.current.status).toBe('ready');
    await sendMarkerRequest(store);
    expect(paths()).toEqual([API_PATHS.fleetStatistics, MARKER_PATH]);
  });
});
