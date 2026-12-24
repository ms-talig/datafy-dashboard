// Runs the real application against the real server app over HTTP.
// Only the browser layout is simulated. Data is synthetic.
import { createServer, type IncomingMessage, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { Provider } from 'react-redux';
import { expect } from 'vitest';
import type { RequestContext } from '../../shared/api/contracts.ts';
import { createApp } from '../../server/app.ts';
import { testVolumes } from '../../server/test-fixtures/volumes.ts';
import App from '../../src/App.tsx';
import { createAppStore } from '../../src/client/index.ts';

type Matches = (request: string) => boolean;

export interface Gate {
  /** Resolves when a matching request has arrived. */
  arrived: Promise<void>;
  release(): void;
}

interface PendingGate {
  matches: Matches;
  stage: 'request' | 'response';
  arrive(): void;
  released: Promise<void>;
}

/** The server with a request log, and gates that hold one request or response. */
export interface TestServer {
  baseUrl: string;
  /** Every request so far, for example "GET /api/volumes?filter=all". */
  requests: string[];
  /** Holds the next match before the server handles it. */
  holdRequest(matches: Matches): Gate;
  /** Lets the server handle the next match, but holds its answer. */
  holdResponse(matches: Matches): Gate;
  close(): Promise<void>;
}

/** The part of the client's state that tells whether a request is in flight. */
interface RequestState {
  api: Record<'queries' | 'mutations', Record<string, { status: string } | undefined>>;
}

function deferred() {
  let resolve = () => {};
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const describeRequest = ({ method, url }: IncomingMessage) => `${method} ${url}`;

export async function startServer(): Promise<TestServer> {
  const app = createApp({ defaultVolumes: testVolumes() });
  const requests: string[] = [];
  const gates: PendingGate[] = [];

  const takeGate = (stage: PendingGate['stage'], request: string) => {
    const index = gates.findIndex((gate) => gate.stage === stage && gate.matches(request));
    return index < 0 ? undefined : gates.splice(index, 1)[0];
  };

  const server: Server = createServer((request, response) => {
    const name = describeRequest(request);
    requests.push(name);

    const responseGate = takeGate('response', name);
    if (responseGate) {
      const end = response.end.bind(response) as (...args: unknown[]) => typeof response;
      response.end = ((...args: unknown[]) => {
        // The server has finished its work; only the delivery waits.
        responseGate.arrive();
        void responseGate.released.then(() => end(...args));
        return response;
      }) as typeof response.end;
    }

    const requestGate = takeGate('request', name);
    if (!requestGate) {
      app(request, response);
      return;
    }
    requestGate.arrive();
    void requestGate.released.then(() => app(request, response));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));

  const addGate = (stage: PendingGate['stage'], matches: Matches): Gate => {
    const arrival = deferred();
    const release = deferred();
    gates.push({ stage, matches, arrive: arrival.resolve, released: release.promise });
    return { arrived: arrival.promise, release: release.resolve };
  };

  return {
    baseUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    requests,
    holdRequest: (matches) => addGate('request', matches),
    holdResponse: (matches) => addGate('response', matches),
    close: () =>
      new Promise((done) => {
        server.close(() => done());
        server.closeAllConnections();
      }),
  };
}

/** Opens the application as a new browser session: a new store, the same server. */
export function openApp(
  server: TestServer,
  options: Partial<RequestContext> = {},
  /** Rendered beside the application, with the same store. */
  probe?: ReactNode,
) {
  const context: RequestContext = { dataset: 'default', scenario: 'normal', ...options };
  const store = createAppStore(context, { baseUrl: server.baseUrl });
  // An open drawer disables pointer events on the page behind it.
  const user = userEvent.setup({ pointerEventsCheck: 0 });
  const view = render(
    <>
      <App store={store} />
      {probe && <Provider store={store}>{probe}</Provider>}
    </>,
  );
  /**
   * Waits until the client has no request in flight. A refetch is marked as
   * pending when it is triggered, before it is sent, so after this point the
   * server's log holds every request that the last action caused.
   */
  const idle = () =>
    waitFor(() => {
      const { api } = store.getState() as RequestState;
      const entries = [...Object.values(api.queries), ...Object.values(api.mutations)];
      expect(entries.filter((entry) => entry?.status === 'pending')).toEqual([]);
    });
  return { user, idle, ...view };
}

export type User = ReturnType<typeof openApp>['user'];

export const stat = (title: string) => screen.getByRole('region', { name: title, hidden: true });

export const rowOf = (id: string) =>
  screen.getByRole('button', { name: id, hidden: true }).closest('tr') as HTMLElement;

export const volumeView = () => screen.getByRole('combobox', { name: 'Volume view' });

export async function chooseFilter(user: User, option: RegExp) {
  volumeView().focus();
  await user.keyboard('{Enter}');
  await user.click(await screen.findByRole('option', { name: option }));
}

/** Opens a volume and waits for its review form. */
export async function openVolume(user: User, id: string) {
  await user.click(await screen.findByRole('button', { name: id }));
  const drawer = await screen.findByRole('dialog');
  await within(drawer).findByRole('textbox', { name: 'Review note' });
  return within(drawer);
}

/** Calls the server directly, as another client would. */
export async function callApi(server: TestServer, path: string, note?: unknown) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    method: note === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json' },
    ...(note === undefined ? {} : { body: JSON.stringify({ note }) }),
  });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}
