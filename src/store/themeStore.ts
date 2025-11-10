import {create} from 'zustand';
import {ThemeMode} from '../types';

interface ThemeState {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
}

export const useThemeStore = create<ThemeState>(set => ({
  theme: 'light',
  setTheme: (theme: ThemeMode) => set({theme}),
}));
