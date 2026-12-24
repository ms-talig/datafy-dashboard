// Normalizes every transport failure into ClientError (D5-7).
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ClientError } from '../../contracts/client.ts';
import { isApiError } from './validate.ts';

export function invalidResponse(status?: number): ClientError {
  return {
    code: 'INVALID_RESPONSE',
    message: 'The server sent an unexpected response.',
    ...(status === undefined ? {} : { status }),
  };
}

export function toClientError(error: FetchBaseQueryError): ClientError {
  switch (error.status) {
    case 'FETCH_ERROR':
      return { code: 'NETWORK_ERROR', message: 'The server could not be reached.' };
    case 'TIMEOUT_ERROR':
      return { code: 'TIMEOUT_ERROR', message: 'The server did not respond in time.' };
    case 'PARSING_ERROR':
      return invalidResponse(error.originalStatus);
    case 'CUSTOM_ERROR':
      return invalidResponse();
    default:
      return isApiError(error.data)
        ? { code: error.data.code, message: error.data.message, status: error.status }
        : invalidResponse(error.status);
  }
}
