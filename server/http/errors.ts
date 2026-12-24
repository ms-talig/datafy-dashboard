// Every error response is an ApiError with the status of its code (IF-2, D5-6).
import type { ErrorRequestHandler, RequestHandler } from 'express';
import type { ApiError, ApiErrorCode } from '../../shared/api/contracts.ts';
import { DomainError } from '../domain/errors.ts';

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  INVALID_REQUEST: 400,
  INVALID_NOTE: 400,
  NOT_FOUND: 404,
  ALREADY_REVIEWED: 409,
  SERVER_ERROR: 500,
};

/** Body parsing and URL decoding errors of Express carry a 4xx status. */
function isClientError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null || !('status' in error)) return false;
  return typeof error.status === 'number' && error.status >= 400 && error.status < 500;
}

function toApiError(error: unknown): ApiError {
  if (error instanceof DomainError) return { code: error.code, message: error.message };
  if (isClientError(error)) {
    return { code: 'INVALID_REQUEST', message: 'The request is not valid.' };
  }
  // Unexpected: keep the details on the server.
  console.error(error);
  return { code: 'SERVER_ERROR', message: 'Something went wrong on the server. Try again.' };
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, next) => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const body = toApiError(error);
  response.status(STATUS_BY_CODE[body.code]).json(body);
};

export const notFoundHandler: RequestHandler = () => {
  throw new DomainError('NOT_FOUND', 'This resource does not exist.');
};
