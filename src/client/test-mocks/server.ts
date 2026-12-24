// MSW server for client tests, with a log of the requests sent.
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest';
import type { StoredVolume } from '../../../shared/domain/types.ts';
import { createMockApi } from './handlers.ts';

export const server = setupServer();

export interface SentRequest {
  method: string;
  path: string;
  params: Record<string, string>;
}

const sent: SentRequest[] = [];

/** Starts interception for a test file and clears the log and handlers between tests. */
export function startMockServer() {
  beforeAll(() => {
    server.listen({ onUnhandledFrame: 'error' });
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url);
      sent.push({
        method: request.method,
        path: url.pathname,
        params: Object.fromEntries(url.searchParams),
      });
    });
  });
  beforeEach(() => {
    sent.length = 0;
  });
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  return {
    requests: (path?: string) => sent.filter((r) => path === undefined || r.path === path),
    mockApi(volumes?: StoredVolume[]) {
      const api = createMockApi(volumes);
      server.use(...api.handlers);
      return api;
    },
  };
}
