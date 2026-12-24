// FR-46 to FR-48, IF-15, D3-14, D5-11.
import { act, render, screen, waitFor } from '@testing-library/react';
import { http } from 'msw/http';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import type { PageState } from '../../contracts/client.ts';
import { restartList } from '../api/listRestart.ts';
import { createDeferred } from '../test-mocks/deferred.ts';
import { apiError, apiUrl } from '../test-mocks/handlers.ts';
import { createTestStore, renderWithStore } from '../test-mocks/render.tsx';
import { server, startMockServer } from '../test-mocks/server.ts';
import { useInitialPageData } from './useInitialPageData.ts';
import { useSelectedFilter } from './useSelectedFilter.ts';
import { useVolumeList } from './useVolumeList.ts';

const mock = startMockServer();
const INITIAL_PATHS = [API_PATHS.volumes, API_PATHS.fleetStatistics, API_PATHS.fleetHistory];
const sortedPaths = () => mock.requests().map((r) => r.path).sort();

const failing = (path: string) =>
  http.get(apiUrl(path), () => apiError(500, 'SERVER_ERROR', 'Failed.'));

function renderPage() {
  const states: PageState[] = [];
  const rendered = renderWithStore(() => {
    const data = useInitialPageData();
    states.push(data.state);
    return data;
  });
  const reaches = (state: PageState) =>
    waitFor(() => expect(rendered.result.current.state).toBe(state));
  const retry = () => act(() => rendered.result.current.retry());
  return { ...rendered, states, reaches, retry };
}

describe('useInitialPageData', () => {
  it('sends the three initial requests and becomes ready', async () => {
    mock.mockApi();
    const page = renderPage();
    expect(page.result.current.state).toBe('loading');
    await page.reaches('ready');
    expect(sortedPaths()).toEqual([...INITIAL_PATHS].sort());
    expect(mock.requests(API_PATHS.fleetHistory)[0].params.range).toBe('3h');
  });

  it('is empty for a dataset without volumes', async () => {
    mock.mockApi([]);
    const page = renderPage();
    await page.reaches('empty');
  });

  it.each(INITIAL_PATHS)(
    'is an error when %s fails; retry reloads all three through loading',
    async (path) => {
      mock.mockApi();
      server.use(failing(path));
      const page = renderPage();
      await page.reaches('error');
      await waitFor(() => expect(mock.requests()).toHaveLength(3));

      // The retry fails too: loading first, then error again.
      const response = createDeferred();
      server.use(
        http.get(apiUrl(path), async () => {
          await response.promise;
          return apiError(500, 'SERVER_ERROR', 'Failed.');
        }),
      );
      page.retry();
      await page.reaches('loading');
      response.resolve();
      await page.reaches('error');
      await waitFor(() => expect(mock.requests()).toHaveLength(6));

      server.resetHandlers();
      mock.mockApi();
      page.retry();
      await page.reaches('ready');
      expect(sortedPaths()).toEqual([...INITIAL_PATHS, ...INITIAL_PATHS, ...INITIAL_PATHS].sort());
    },
  );

  it('stays ready when a later filter fails, also while that filter is selected', async () => {
    mock.mockApi();
    const page = renderWithStore(() => {
      const filter = useSelectedFilter();
      return { data: useInitialPageData(), list: useVolumeList(filter) };
    });
    await waitFor(() => expect(page.result.current.data.state).toBe('ready'));
    server.use(failing(API_PATHS.volumes));
    act(() => void page.store.dispatch(restartList('Supported')));
    await waitFor(() => expect(page.result.current.list.status).toBe('error'));
    expect(page.result.current.data.state).toBe('ready');
    expect(mock.requests(API_PATHS.volumes)).toHaveLength(2);
  });

  it('keeps a list success when the filter changes before the page is ready', async () => {
    mock.mockApi();
    const response = createDeferred();
    server.use(
      http.get(apiUrl(API_PATHS.fleetHistory), async () => void (await response.promise)),
    );
    const page = renderPage();
    await waitFor(() => expect(mock.requests()).toHaveLength(3));
    const context = page.store.dispatch((_d, _g, extra) => extra);
    await waitFor(() => expect(context.pageLoad.list).toBe(true));
    server.use(failing(API_PATHS.volumes));
    act(() => void page.store.dispatch(restartList('Supported')));
    response.resolve();
    await page.reaches('ready');
  });

  it('sends one first-page request for a filter change while both hooks subscribe', async () => {
    mock.mockApi();
    const response = createDeferred();
    server.use(
      http.get(apiUrl(API_PATHS.fleetHistory), async () => void (await response.promise)),
    );
    const page = renderWithStore(() => ({
      data: useInitialPageData(),
      list: useVolumeList(useSelectedFilter()),
    }));
    await waitFor(() => expect(page.result.current.list.status).toBe('ready'));
    act(() => void page.store.dispatch(restartList('Supported')));
    await waitFor(() => expect(page.result.current.list.status).toBe('ready'));
    response.resolve();
    await waitFor(() => expect(page.result.current.data.state).toBe('ready'));
    const filters = mock.requests(API_PATHS.volumes).map((r) => r.params.filter);
    expect(filters).toEqual(['all', 'supported']);
    const keys = Object.keys(page.store.getState().api.queries);
    expect(keys.filter((key) => key.startsWith('listVolumes'))).toEqual([
      'listVolumes({"filter":"Supported"})',
    ]);
  });

  it.each([API_PATHS.volumes, API_PATHS.fleetStatistics])(
    'hands the list over to a panel hidden in the error state (%s failed)',
    async (path) => {
      mock.mockApi();
      server.use(
        http.get(apiUrl(path), () => apiError(500, 'SERVER_ERROR', 'Failed.'), { once: true }),
      );
      function Panel() {
        const list = useVolumeList(useSelectedFilter());
        return <p>list {list.status}</p>;
      }
      let retry = () => {};
      function Page() {
        const data = useInitialPageData();
        retry = data.retry;
        return (
          <>
            <p>page {data.state}</p>
            {data.state !== 'error' && <Panel />}
          </>
        );
      }
      render(
        <Provider store={createTestStore()}>
          <Page />
        </Provider>,
      );
      await screen.findByText('page error');
      await waitFor(() => expect(mock.requests()).toHaveLength(3));
      expect(screen.queryByText(/^list/)).toBeNull();

      act(() => retry());
      await screen.findByText('page ready');
      await screen.findByText('list ready');
      // One first-page request at start and one by Retry; none by the panel.
      expect(mock.requests(API_PATHS.volumes)).toHaveLength(2);
    },
  );
});
