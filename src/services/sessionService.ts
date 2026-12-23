import { SAMPLE_SESSIONS } from '../data/sessions';
import type { Booking, Category, TutoringSession } from '../types';
import { getJSON, STORAGE_KEYS } from './storage';
import { isSupabaseConfigured, supabase } from './supabase';

interface SessionRow {
  id: string;
  title: string;
  subject: string;
  category: string;
  description: string;
  tutor_id: string;
  tutor_name: string;
  tutor_department: string;
  tutor_rating: number | string;
  tutor_avatar_color: string | null;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string;
  building: string;
  latitude: number | string;
  longitude: number | string;
  capacity: number;
  enrolled: number;
  created_at: string;
}

export function mapSessionRow(row: SessionRow): TutoringSession {
  return {
    id: row.id,
    title: row.title,
    subject: row.subject,
    category: row.category as Category,
    description: row.description,
    tutor: {
      id: row.tutor_id,
      name: row.tutor_name,
      department: row.tutor_department,
      rating: Number(row.tutor_rating),
      avatarColor: row.tutor_avatar_color ?? '#1D3F72',
    },
    dayOfWeek: row.day_of_week,
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
    room: row.room,
    building: row.building,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    capacity: row.capacity,
    enrolled: row.enrolled,
    createdAt: row.created_at,
  };
}

/**
 * In local mode, sample sessions are adjusted by the user's own
 * confirmed bookings so seat counts update as they book and cancel.
 */
async function applyLocalEnrollment(sessions: TutoringSession[]): Promise<TutoringSession[]> {
  const bookings = await getJSON<Booking[]>(STORAGE_KEYS.localBookings, []);
  const confirmedBySession = new Map<string, number>();
  for (const booking of bookings) {
    if (booking.status !== 'confirmed') continue;
    confirmedBySession.set(booking.sessionId, (confirmedBySession.get(booking.sessionId) ?? 0) + 1);
  }
  return sessions.map((session) => ({
    ...session,
    enrolled: session.enrolled + (confirmedBySession.get(session.id) ?? 0),
  }));
}

export const sessionService = {
  async fetchSessions(): Promise<TutoringSession[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('tutoring_sessions')
        .select('*')
        .order('day_of_week', { ascending: true })
        .order('start_time', { ascending: true });
      if (error) throw new Error(error.message);
      return ((data ?? []) as SessionRow[]).map(mapSessionRow);
    }
    return applyLocalEnrollment(SAMPLE_SESSIONS);
  },

  async fetchSessionById(id: string): Promise<TutoringSession | null> {
    if (supabase) {
      const { data, error } = await supabase.from('tutoring_sessions').select('*').eq('id', id).maybeSingle();
      if (error) throw new Error(error.message);
      return data ? mapSessionRow(data as SessionRow) : null;
    }
    const sessions = await applyLocalEnrollment(SAMPLE_SESSIONS);
    return sessions.find((session) => session.id === id) ?? null;
  },
};
