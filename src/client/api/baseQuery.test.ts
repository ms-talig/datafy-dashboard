// IF-1, IF-2, IF-12, A5-2, NFR-14.
import type { BaseQueryApi } from '@reduxjs/toolkit/query';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { API_PATHS, CLIENT_TIMEOUT_MS } from '../../../shared/api/contracts.ts';
import { createStoreContext } from '../store/context.ts';
import { apiUrl, BASE_URL } from '../test-mocks/handlers.ts';
import { server, startMockServer } from '../test-mocks/server.ts';
import { baseQuery, type ApiRequest } from './baseQuery.ts';
import { isStatistics } from './validate.ts';

const mock = startMockServer();
afterEach(() => vi.useRealTimers());

const statistics: ApiRequest = { path: API_PATHS.fleetStatistics, isValid: isStatistics };
const statisticsUrl = apiUrl(API_PATHS.fleetStatistics);

async function run(request: ApiRequest) {
  const controller = new AbortController();
  const api: BaseQueryApi = {
    signal: controller.signal,
    abort: () => controller.abort(),
    dispatch: vi.fn(),
    getState: () => ({}),
    extra: createStoreContext({ dataset: 'scale', scenario: 'delay-details' }, BASE_URL),
    endpoint: 'test',
    type: 'query',
  };
  return baseQuery(request, api, {});
}

describe('baseQuery', () => {
  it('attaches dataset and scenario to a data request', async () => {
    mock.mockApi();
    await run(statistics);
    expect(mock.requests()[0].params).toEqual({ dataset: 'scale', scenario: 'delay-details' });
  });

  it('rejects a successful body that does not match the contract', async () => {
    server.use(http.get(statisticsUrl, () => HttpResponse.json({ total: 1 })));
    const result = await run(statistics);
    expect(result.error).toMatchObject({ code: 'INVALID_RESPONSE', status: 200 });
  });

  it('rejects a successful body that is not JSON', async () => {
    server.use(http.get(statisticsUrl, () => new HttpResponse('<html>')));
    const result = await run(statistics);
    expect(result.error).toMatchObject({ code: 'INVALID_RESPONSE' });
  });

  it('keeps the server code and message of an error response', async () => {
    const body = { code: 'SERVER_ERROR', message: 'Simulated failure.' };
    server.use(http.get(statisticsUrl, () => HttpResponse.json(body, { status: 500 })));
    const result = await run(statistics);
    expect(result.error).toEqual({ ...body, status: 500 });
  });

  it('reports an unreachable server as NETWORK_ERROR', async () => {
    server.use(http.get(statisticsUrl, () => HttpResponse.error()));
    const result = await run(statistics);
    expect(result.error).toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('ends a request without response at the client timeout', async () => {
    vi.useFakeTimers();
    server.use(http.get(statisticsUrl, () => new Promise<never>(() => {})));
    let settled = false;
    const pending = run(statistics).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(CLIENT_TIMEOUT_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect((await pending).error).toMatchObject({ code: 'TIMEOUT_ERROR' });
  });
});
