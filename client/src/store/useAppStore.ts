import { create } from 'zustand';
import { User } from '@/types';
import { api } from '@/lib/api';
import { resetQueryCache } from '@/lib/queryClient';

interface AppState {
  user: User | null;
  token: string | null;
  effectsEnabled: boolean;
  aiOrbOpen: boolean;
  authLoading: boolean;
  setAuth: (token: string, user: User) => void;
  setUser: (user: User) => void;
  logout: () => void;
  fetchMe: () => Promise<void>;
  toggleEffects: () => void;
  setAiOrbOpen: (open: boolean) => void;
}

const initialToken = typeof window !== 'undefined' ? localStorage.getItem('talenttrail_token') : null;
if (typeof document !== 'undefined') {
  // TalentTrail currently has one intentionally designed visual system.
  // Clear the retired theme preference so old sessions stay consistent.
  localStorage.removeItem('talenttrail_theme');
  document.documentElement.classList.remove('dark');
  document.documentElement.classList.add('light');
}

export const useAppStore = create<AppState>((set, get) => ({
  user: null,
  token: initialToken,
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

  toggleEffects: () => set((s) => ({ effectsEnabled: !s.effectsEnabled })),
  setAiOrbOpen: (open) => set({ aiOrbOpen: open }),
}));

