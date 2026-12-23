import type { AuthUser } from '../types';
import { getJSON, removeKey, setJSON, STORAGE_KEYS } from './storage';
import { isSupabaseConfigured, supabase } from './supabase';

export interface LocalUserRecord {
  id: string;
  email: string;
  password: string;
  fullName: string;
  studentId: string;
  program: string;
  createdAt: string;
}

export interface AuthResult {
  user: AuthUser | null;
  error: string | null;
  /** Extra info, e.g. "check your email to confirm your account". */
  message?: string;
}

function mapSupabaseUser(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }): AuthUser {
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    email: user.email ?? '',
    fullName: typeof meta.full_name === 'string' ? meta.full_name : '',
    studentId: typeof meta.student_id === 'string' ? meta.student_id : '',
  };
}

function mapAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('already registered') || lower.includes('already exists')) {
    return 'An account with this email already exists.';
  }
  if (lower.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email first. Check your inbox for the confirmation link.';
  }
  return message;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

async function readLocalUsers(): Promise<LocalUserRecord[]> {
  // No default accounts. Users must register before they can log in.
  return getJSON<LocalUserRecord[]>(STORAGE_KEYS.localUsers, []);
}

async function toAuthUser(record: LocalUserRecord): Promise<AuthUser> {
  const user: AuthUser = {
    id: record.id,
    email: record.email,
    fullName: record.fullName,
    studentId: record.studentId,
  };
  await setJSON(STORAGE_KEYS.localSession, user);
  return user;
}

export interface RegisterPayload {
  fullName: string;
  studentId: string;
  program: string;
  email: string;
  password: string;
}

export const authService = {
  isLocalMode: !isSupabaseConfigured,

  async getCurrentUser(): Promise<AuthUser | null> {
    if (supabase) {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) return null;
      return mapSupabaseUser(data.session.user);
    }
    return getJSON<AuthUser | null>(STORAGE_KEYS.localSession, null);
  },

  async register(payload: RegisterPayload): Promise<AuthResult> {
    const email = normalizeEmail(payload.email);
    const fullName = payload.fullName.trim();
    const studentId = payload.studentId.trim();
    const program = payload.program.trim();

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: payload.password,
        options: { data: { full_name: fullName, student_id: studentId, program } },
      });
      if (error) return { user: null, error: mapAuthError(error.message) };
      // Supabase hides duplicate emails when email confirmation is on:
      // it returns a user with an empty identities array instead.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { user: null, error: 'An account with this email already exists.' };
      }
      if (!data.session || !data.user) {
        return {
          user: null,
          error: null,
          message: 'Account created. Check your email to confirm it, then log in.',
        };
      }
      return { user: mapSupabaseUser(data.user), error: null };
    }

    const users = await readLocalUsers();
    if (users.some((user) => user.email === email)) {
      return { user: null, error: 'An account with this email already exists.' };
    }
    const record: LocalUserRecord = {
      id: `local-${Date.now()}`,
      email,
      password: payload.password,
      fullName,
      studentId,
      program,
      createdAt: new Date().toISOString(),
    };
    await setJSON(STORAGE_KEYS.localUsers, [...users, record]);
    const user = await toAuthUser(record);
    return { user, error: null };
  },

  async login(emailInput: string, password: string): Promise<AuthResult> {
    const email = normalizeEmail(emailInput);
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) {
        return { user: null, error: mapAuthError(error?.message ?? 'Login failed.') };
      }
      return { user: mapSupabaseUser(data.user), error: null };
    }

    const users = await readLocalUsers();
    const record = users.find((user) => user.email === email);
    if (!record || record.password !== password) {
      return { user: null, error: 'Incorrect email or password.' };
    }
    const user = await toAuthUser(record);
    return { user, error: null };
  },

  async logout(): Promise<void> {
    if (supabase) {
      await supabase.auth.signOut();
      return;
    }
    await removeKey(STORAGE_KEYS.localSession);
  },
};
