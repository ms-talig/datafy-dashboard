// Renders a hook against a new store pointed at the mock server.
import { renderHook } from '@testing-library/react';
import { StrictMode, type ReactNode } from 'react';
import { Provider } from 'react-redux';
import type { RequestContext } from '../../../shared/api/contracts.ts';
import { createAppStore } from '../store/store.ts';
import { BASE_URL } from './handlers.ts';

export function createTestStore(context: Partial<RequestContext> = {}) {
  return createAppStore(
    { dataset: 'default', scenario: 'normal', ...context },
    { baseUrl: BASE_URL },
  );
}

export function renderWithStore<Result, Props>(
  hook: (props: Props) => Result,
  { store = createTestStore(), initialProps, strict = false } = {} as {
    store?: ReturnType<typeof createTestStore>;
    initialProps?: Props;
    strict?: boolean;
  },
) {
  const wrapper = ({ children }: { children: ReactNode }) => {
    const provider = <Provider store={store}>{children}</Provider>;
    return strict ? <StrictMode>{provider}</StrictMode> : provider;
  };
  return { store, ...renderHook(hook, { wrapper, initialProps }) };
}
