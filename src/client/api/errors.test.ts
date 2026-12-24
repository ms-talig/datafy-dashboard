// D5-7, FR-39, FR-40.
import { describe, expect, it } from 'vitest';
import { toClientError } from './errors.ts';

describe('toClientError', () => {
  it('maps a failed fetch to NETWORK_ERROR', () => {
    const error = toClientError({ status: 'FETCH_ERROR', error: 'x' });
    expect(error).toMatchObject({ code: 'NETWORK_ERROR' });
  });

  it('maps a timeout to TIMEOUT_ERROR', () => {
    const error = toClientError({ status: 'TIMEOUT_ERROR', error: 'x' });
    expect(error).toMatchObject({ code: 'TIMEOUT_ERROR' });
  });

  it('keeps the server code, message and status', () => {
    const data = { code: 'ALREADY_REVIEWED', message: 'Already reviewed.' };
    expect(toClientError({ status: 409, data })).toEqual({ ...data, status: 409 });
  });

  it.each([
    ['an unknown code', { code: 'OTHER', message: 'x' }],
    ['no message', { code: 'NOT_FOUND' }],
    ['a text body', 'Not found'],
  ])('maps an error response with %s to INVALID_RESPONSE', (_name, data) => {
    const error = toClientError({ status: 500, data });
    expect(error).toMatchObject({ code: 'INVALID_RESPONSE', status: 500 });
  });

  it('maps a body that is not JSON to INVALID_RESPONSE', () => {
    const error = toClientError({
      status: 'PARSING_ERROR',
      originalStatus: 200,
      data: '<html>',
      error: 'x',
    });
    expect(error).toMatchObject({ code: 'INVALID_RESPONSE', status: 200 });
  });
});
