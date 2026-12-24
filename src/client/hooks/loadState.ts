// Adapts a query result to LoadState (IF-15). Only data of the current
// arguments is ready (D3-15).
import { invalidResponse } from '../api/errors.ts';
import type { ClientError, LoadState } from '../../contracts/client.ts';

export interface QuerySnapshot<T> {
  currentData?: T;
  isFetching: boolean;
  isError: boolean;
  error?: unknown;
}

const isAbort = (error: unknown) =>
  typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';

/** The base query only returns ClientError; anything else is a thrown serialized error. */
export function asClientError(error: unknown): ClientError {
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error
    ? (error as ClientError)
    : invalidResponse();
}

export function toLoadState<T>(query: QuerySnapshot<T>, retry: () => void): LoadState<T> {
  if (query.currentData !== undefined) return { status: 'ready', data: query.currentData };
  // RTK Query keeps the old error while the same arguments are retried.
  if (query.isFetching || !query.isError || isAbort(query.error)) return { status: 'loading' };
  return { status: 'error', error: asClientError(query.error), retry };
}
