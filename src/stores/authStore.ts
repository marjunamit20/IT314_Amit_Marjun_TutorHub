import { create } from 'zustand';
import { authService, type RegisterPayload } from '../services/authService';
import type { AuthUser } from '../types';

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

interface AuthState {
  user: AuthUser | null;
  status: AuthStatus;
  error: string | null;
  infoMessage: string | null;
  /** Restore the saved session on app start. */
  initialize: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<{ ok: boolean; message?: string }>;
  logout: () => Promise<void>;
  updateUser: (patch: Partial<AuthUser>) => void;
  clearError: () => void;
  clearInfoMessage: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  status: 'loading',
  error: null,
  infoMessage: null,

  initialize: async () => {
    try {
      const user = await authService.getCurrentUser();
      set({ user, status: user ? 'authenticated' : 'unauthenticated' });
    } catch {
      set({ user: null, status: 'unauthenticated' });
    }
  },

  login: async (email, password) => {
    set({ error: null, infoMessage: null });
    const result = await authService.login(email, password);
    if (result.error || !result.user) {
      set({ error: result.error ?? 'Login failed.' });
      return false;
    }
    set({ user: result.user, status: 'authenticated', error: null });
    return true;
  },

  register: async (payload) => {
    set({ error: null, infoMessage: null });
    const result = await authService.register(payload);
    if (result.error) {
      set({ error: result.error });
      return { ok: false };
    }
    if (!result.user) {
      set({ infoMessage: result.message ?? 'Account created. You can log in now.' });
      return { ok: true, message: result.message };
    }
    set({ user: result.user, status: 'authenticated', error: null });
    return { ok: true };
  },

  logout: async () => {
    try {
      await authService.logout();
    } finally {
      set({ user: null, status: 'unauthenticated', error: null, infoMessage: null });
    }
  },

  updateUser: (patch) => {
    set((state) => (state.user ? { user: { ...state.user, ...patch } } : state));
  },

  clearError: () => set({ error: null }),
  clearInfoMessage: () => set({ infoMessage: null }),
}));
