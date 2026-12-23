import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  localUsers: '@tutorhub/local_users',
  localSession: '@tutorhub/local_session',
  localProfiles: '@tutorhub/local_profiles',
  localBookings: '@tutorhub/local_bookings',
  searchHistory: '@tutorhub/search_history',
} as const;

export async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function setJSON(key: string, value: unknown): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(value));
}

export async function removeKey(key: string): Promise<void> {
  await AsyncStorage.removeItem(key);
}
