// The only code that knows the transport (C-14): builds the URL, attaches the
// request context (IF-1), applies the timeout and checks the response.
import { fetchBaseQuery, type BaseQueryFn } from '@reduxjs/toolkit/query';
import { CLIENT_TIMEOUT_MS } from '../../../shared/api/contracts.ts';
import type { ClientError } from '../../contracts/client.ts';
import type { StoreContext } from '../store/context.ts';
import { invalidResponse, toClientError } from './errors.ts';

export interface ApiRequest {
  /** Built from API_PATHS. */
  path: string;
  method?: 'POST';
  params?: Record<string, string | number>;
  body?: unknown;
  isValid?(data: unknown): boolean;
}

const transport = fetchBaseQuery({ timeout: CLIENT_TIMEOUT_MS });

export interface ReadMeta {
  /** The review version when the request started (D6-6). */
  reviewVersion: number;
}

export const baseQuery: BaseQueryFn<ApiRequest, unknown, ClientError, object, ReadMeta> = async (
  { path, method = 'GET', params, body, isValid },
  api,
  extraOptions,
) => {
  // RTK Query types the thunk extra argument as unknown; createAppStore sets it.
  const { baseUrl, request, reconciliation } = api.extra as StoreContext;
  const meta: ReadMeta = { reviewVersion: reconciliation.reviewVersion };
  const result = await transport(
    {
      url: `${baseUrl}${path}`,
      method,
      body,
      params: {
        ...params,
        dataset: request.dataset,
        scenario: request.scenario,
      },
    },
    api,
    extraOptions,
  );
  if (result.error) return { error: toClientError(result.error) };

  const status = result.meta?.response?.status;
  const isExpected = status === 200 && (isValid?.(result.data) ?? true);
  return isExpected ? { data: result.data, meta } : { error: invalidResponse(status) };
};
