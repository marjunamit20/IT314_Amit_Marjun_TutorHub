import React, { createContext, useContext, useEffect } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { useAuthStore } from '../stores/authStore';
import type { AuthUser } from '../types';
interface AuthContextValue { isLocalMode: boolean; user: AuthUser | null; loading: boolean; }
const AuthContext = createContext<AuthContextValue | undefined>(undefined);
function mapSessionUser(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): AuthUser {
  const meta = user.user_metadata ?? {};
  return { id: user.id, email: user.email ?? '', fullName: typeof meta.full_name === 'string' ? meta.full_name : '', studentId: typeof meta.student_id === 'string' ? meta.student_id : '' };
}
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const initialize = useAuthStore((state) => state.initialize);
  const user = useAuthStore((state) => state.user);
  const status = useAuthStore((state) => state.status);
  useEffect(() => { void initialize(); }, [initialize]);
  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        if (event === 'SIGNED_OUT') useAuthStore.setState({ user: null, status: 'unauthenticated' });
        return;
      }
      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        useAuthStore.setState({ user: mapSessionUser(session.user), status: 'authenticated' });
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return <AuthContext.Provider value={{ isLocalMode: !isSupabaseConfigured, user, loading: status === 'loading' }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside an AuthProvider.');
  return value;
}
/** Backward-compatible name used by the existing Profile screen. */
export const useAuthContext = useAuth;
