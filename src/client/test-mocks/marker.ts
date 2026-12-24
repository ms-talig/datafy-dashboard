// A deterministic later point for "no other request" assertions. A request
// reaches the server log asynchronously, so reading the log straight after an
// action can miss one that is already on its way.
import { act } from '@testing-library/react';
import { API_PATHS } from '../../../shared/api/contracts.ts';
import { api } from '../api/api.ts';
import type { createTestStore } from './render.tsx';

const MARKER_ID = 'vol-marker';
export const MARKER_PATH = API_PATHS.volumeHistory(MARKER_ID);

/**
 * Sends one known request and awaits its answer. It takes the same path to the
 * server as any other request of the store, so every request started before
 * this call is in the log when it returns.
 */
export async function sendMarkerRequest(store: ReturnType<typeof createTestStore>) {
  await act(async () => {
    await store.dispatch(
      api.endpoints.getVolumeHistory.initiate(
        { id: MARKER_ID, range: '3h' },
        { subscribe: false, forceRefetch: true },
      ),
    );
  });
}
