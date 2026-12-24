import type { ApiErrorCode } from '../../shared/api/contracts.ts';

/** A failure with a code of the API contract; the HTTP layer maps it to a status. */
export class DomainError extends Error {
  override name = 'DomainError';
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}
