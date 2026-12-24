import { configureStore } from '@reduxjs/toolkit';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { http, HttpResponse } from 'msw/http';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { API_PATHS } from '../shared/api/contracts.ts';
import * as ui from '../src/ui/index.ts';

const ORIGIN = 'http://localhost:4000';
const server = setupServer(
  http.get(`${ORIGIN}${API_PATHS.fleetStatistics}`, () => HttpResponse.json({ totalVolumes: 12 })),
);

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }));
afterAll(() => server.close());

describe('test infrastructure', () => {
  it('runs in jsdom with the shared UI library available', () => {
    expect(document.body).toBeInTheDocument();
    expect(ui.Button).toBeTypeOf('function');
  });

  it('intercepts an RTK Query request made from jsdom', async () => {
    const api = createApi({
      baseQuery: fetchBaseQuery({ baseUrl: ORIGIN, timeout: 5000 }),
      endpoints: (build) => ({
        statistics: build.query<{ totalVolumes: number }, void>({ query: () => API_PATHS.fleetStatistics }),
      }),
    });
    const store = configureStore({
      reducer: { [api.reducerPath]: api.reducer },
      middleware: (getDefault) => getDefault().concat(api.middleware),
    });

    const result = await store.dispatch(api.endpoints.statistics.initiate());

    expect(result.error).toBeUndefined();
    expect(result.data).toEqual({ totalVolumes: 12 });
  });
});
