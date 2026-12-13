import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../api/baseApi';
import authReducer from './authSlice';
import themeReducer from './themeSlice';

const rootReducer = combineReducers({
  auth: authReducer,
  theme: themeReducer,
  [baseApi.reducerPath]: baseApi.reducer
});

export type RootState = ReturnType<typeof rootReducer>;

/**
 * Creates a configured Redux store instance (supports isolated preloadedState in tests).
 */
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware)
  });
}

export const store = makeStore();
export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
