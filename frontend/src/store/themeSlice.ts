import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { ThemeMode } from '../theme/theme';

const THEME_STORAGE_KEY = 'eventdesk_theme';

function loadInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

const themeSlice = createSlice({
  name: 'theme',
  initialState: (): { mode: ThemeMode } => ({ mode: loadInitialTheme() }),
  reducers: {
    toggleTheme(state) {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, state.mode);
      } catch {
        // Ignore storage errors
      }
    },
    setTheme(state, action: PayloadAction<ThemeMode>) {
      state.mode = action.payload;
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, state.mode);
      } catch {
        // Ignore storage errors
      }
    }
  }
});

export const { toggleTheme, setTheme } = themeSlice.actions;
export default themeSlice.reducer;
