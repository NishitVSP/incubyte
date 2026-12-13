import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, AuthUser } from '../types/api';

const AUTH_STORAGE_KEY = 'eventdesk_auth';

export interface AuthState {
  token: string | null;
  user: AuthUser | null;
}

function loadInitialAuth(): AuthState {
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw) as Partial<AuthState>;
    if (typeof parsed.token === 'string' && parsed.user) {
      return { token: parsed.token, user: parsed.user };
    }
  } catch {
    // Ignore malformed localStorage state
  }
  return { token: null, user: null };
}

const authSlice = createSlice({
  name: 'auth',
  initialState: loadInitialAuth,
  reducers: {
    setCredentials(state, action: PayloadAction<AuthResponse>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      try {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(action.payload));
      } catch {
        // Ignore storage quota errors
      }
    },
    logout(state) {
      state.token = null;
      state.user = null;
      try {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }
});

export const { setCredentials, logout } = authSlice.actions;
export default authSlice.reducer;
