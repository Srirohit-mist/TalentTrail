import { create } from 'zustand';
import { User } from '@/types';
import { api } from '@/lib/api';
import { resetQueryCache } from '@/lib/queryClient';

interface AppState {
  user: User | null;
  token: string | null;
  theme: 'dark' | 'light';
  effectsEnabled: boolean;
  aiOrbOpen: boolean;
  authLoading: boolean;
  setAuth: (token: string, user: User) => void;
  setUser: (user: User) => void;
  logout: () => void;
  fetchMe: () => Promise<void>;
  toggleTheme: () => void;
  toggleEffects: () => void;
  setAiOrbOpen: (open: boolean) => void;
}

const initialToken = typeof window !== 'undefined' ? localStorage.getItem('talenttrail_token') : null;
const initialTheme = (typeof window !== 'undefined' && (localStorage.getItem('talenttrail_theme') as 'dark' | 'light')) || 'dark';

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('light', initialTheme === 'light');
  document.documentElement.classList.toggle('dark', initialTheme === 'dark');
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  token: initialToken,
  theme: initialTheme,
  effectsEnabled: true,
  aiOrbOpen: false,
  authLoading: Boolean(initialToken),

  setAuth: (token, user) => {
    // Wipe the previous account's cached queries before switching identity.
    resetQueryCache();
    localStorage.setItem('talenttrail_token', token);
    set({ token, user, authLoading: false });
  },

  setUser: (user) => set({ user }),

  logout: () => {
    localStorage.removeItem('talenttrail_token');
    resetQueryCache();
    set({ token: null, user: null, authLoading: false });
  },

  fetchMe: async () => {
    const token = get().token;
    if (!token) {
      set({ authLoading: false });
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, authLoading: false });
    } catch {
      localStorage.removeItem('talenttrail_token');
      resetQueryCache();
      set({ token: null, user: null, authLoading: false });
    }
  },

  toggleTheme: () => {
    const next = get().theme === 'dark' ? 'light' : 'dark';
    localStorage.setItem('talenttrail_theme', next);
    document.documentElement.classList.toggle('light', next === 'light');
    document.documentElement.classList.toggle('dark', next === 'dark');
    set({ theme: next });
  },

  toggleEffects: () => set((s) => ({ effectsEnabled: !s.effectsEnabled })),
  setAiOrbOpen: (open) => set({ aiOrbOpen: open }),
}));

