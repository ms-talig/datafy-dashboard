// One independent store per application session (IF-1, FR-66).
import { configureStore, type ThunkAction, type UnknownAction } from '@reduxjs/toolkit';
import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { RequestContext } from '../../../shared/api/contracts.ts';
import type { CreateAppStoreOptions } from '../../contracts/client.ts';
import { api } from '../api/api.ts';
import { createReconciliationMiddleware } from '../api/reconciliation.ts';
import { createStoreContext, type StoreContext } from './context.ts';
import { uiSlice } from './uiSlice.ts';

export function createAppStore(ctx: RequestContext, options: CreateAppStoreOptions = {}) {
  const context = createStoreContext(ctx, options.baseUrl ?? '');
  return configureStore({
    reducer: {
      [uiSlice.name]: uiSlice.reducer,
      [api.reducerPath]: api.reducer,
    },
    // Reconciliation precedes the API middleware, so it sees each result first.
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({ thunk: { extraArgument: context } }).concat(
        createReconciliationMiddleware(context),
        api.middleware,
      ),
  });
}

type Store = ReturnType<typeof createAppStore>;
export type RootState = ReturnType<Store['getState']>;
export type AppDispatch = Store['dispatch'];
export type AppThunk<Result = void> = ThunkAction<Result, RootState, StoreContext, UnknownAction>;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

const readContext: AppThunk<StoreContext> = (_dispatch, _getState, context) => context;

/** The context of the store given by the surrounding Provider. */
export function useStoreContext(): StoreContext {
  const dispatch = useAppDispatch();
  const [context] = useState(() => dispatch(readContext));
  return context;
}
