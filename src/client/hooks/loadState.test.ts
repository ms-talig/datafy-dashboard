// IF-15, FR-46, NFR-4.
import { describe, expect, it, vi } from 'vitest';
import { toLoadState } from './loadState.ts';

const retry = vi.fn();
const error = { code: 'TIMEOUT_ERROR', message: 'Too slow.' };

describe('toLoadState', () => {
  it('is ready with data of the current arguments, also after a failed refetch', () => {
    const query = { currentData: 1, isFetching: false, isError: true, error };
    expect(toLoadState(query, retry)).toEqual({ status: 'ready', data: 1 });
  });

  it('is loading while a request runs, also a retry that still holds the old error', () => {
    const query = { isFetching: true, isError: false, error };
    expect(toLoadState(query, retry)).toEqual({ status: 'loading' });
  });

  it('is loading before the first request', () => {
    expect(toLoadState({ isFetching: false, isError: false }, retry)).toEqual({ status: 'loading' });
  });

  it('is an error with retry when the request failed, a timeout included', () => {
    const state = toLoadState({ isFetching: false, isError: true, error }, retry);
    expect(state).toEqual({ status: 'error', error, retry });
  });

  it('never shows an aborted request as an error', () => {
    const query = { isFetching: false, isError: true, error: { name: 'AbortError' } };
    expect(toLoadState(query, retry)).toEqual({ status: 'loading' });
  });

  it('reports a thrown error as an invalid response', () => {
    const query = { isFetching: false, isError: true, error: { name: 'TypeError', message: 'x' } };
    expect(toLoadState(query, retry)).toMatchObject({ error: { code: 'INVALID_RESPONSE' } });
  });
});
