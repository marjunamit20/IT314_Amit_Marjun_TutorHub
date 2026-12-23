import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
const rawKey = (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();

function isValidUrl(value: string): boolean {
  return /^https:\/\/[a-z0-9-]+\.supabase\.(co|in)$/i.test(value);
}

function isUsableKey(value: string): boolean {
  if (!value || value.includes('YOUR_')) return false;
  // Refuse a secret/service-role key on the device. Only publishable/anon keys are safe.
  if (value.startsWith('sb_secret_')) return false;
  try {
    const payload = value.split('.')[1];
    if (payload) {
      const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { role?: string };
      if (decoded.role === 'service_role') return false;
    }
  } catch {
    // Publishable keys (sb_publishable_...) are not JWTs, so a parse failure is fine.
  }
  return true;
}

/** Human-readable reason when the env is missing or invalid. Null when valid. */
export const supabaseConfigError: string | null =
  !rawUrl || !rawKey
    ? 'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.'
    : !isValidUrl(rawUrl)
      ? 'EXPO_PUBLIC_SUPABASE_URL is not a valid Supabase project URL.'
      : !isUsableKey(rawKey)
        ? 'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY is not a valid publishable key.'
        : null;

/**
 * True only when a valid project URL and publishable key are present in .env.
 * The app never uses a service role key on the device.
 */
export const isSupabaseConfigured = supabaseConfigError === null;

/**
 * Supabase client, or null when the app runs in local storage mode.
 * Auth sessions are kept in AsyncStorage so the user stays signed in.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawKey, {
      auth: {
        storage: AsyncStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;
