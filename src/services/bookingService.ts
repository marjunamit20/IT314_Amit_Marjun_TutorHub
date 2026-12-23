import type { Booking, BookingStatus, TutoringSession } from '../types';
import { mapSessionRow } from './sessionService';
import { getJSON, setJSON, STORAGE_KEYS } from './storage';
import { supabase } from './supabase';

export interface CreateBookingPayload {
  userId: string;
  session: TutoringSession;
  studentId: string;
  topic: string;
  notes?: string;
}

interface BookingRow {
  id: string;
  session_id: string;
  user_id: string;
  student_id: string;
  topic: string;
  notes: string | null;
  status: BookingStatus;
  checked_in_at: string | null;
  check_in_distance_m: number | null;
  reminder_id: string | null;
  created_at: string;
  updated_at: string;
  session?: Record<string, unknown> | Record<string, unknown>[] | null;
  tutoring_sessions?: Record<string, unknown> | Record<string, unknown>[] | null;
}

function mapBookingRow(row: BookingRow, fallbackSession?: TutoringSession): Booking {
  const joined = row.session ?? row.tutoring_sessions ?? null;
  const sessionObj = Array.isArray(joined) ? joined[0] : joined;
  const session = sessionObj ? mapSessionRow(sessionObj as unknown as Parameters<typeof mapSessionRow>[0]) : fallbackSession;
  if (!session) throw new Error('Booking is missing its session details.');
  return {
    id: row.id,
    sessionId: row.session_id,
    userId: row.user_id,
    studentId: row.student_id,
    topic: row.topic,
    notes: row.notes,
    status: row.status,
    checkedInAt: row.checked_in_at,
    checkInDistanceM: row.check_in_distance_m,
    reminderId: row.reminder_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    session,
  };
}

const BOOKING_SELECT = '*, session:tutoring_sessions(*)';

async function readLocalBookings(): Promise<Booking[]> {
  return getJSON<Booking[]>(STORAGE_KEYS.localBookings, []);
}

export const bookingService = {
  async fetchBookings(userId: string): Promise<Booking[]> {
    if (supabase) {
      const { data, error } = await supabase
        .from('bookings')
        .select(BOOKING_SELECT)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as BookingRow[]).map((row) => mapBookingRow(row));
    }
    const bookings = await readLocalBookings();
    return bookings
      .filter((booking) => booking.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createBooking(payload: CreateBookingPayload): Promise<Booking> {
    const now = new Date().toISOString();
    if (supabase) {
      const { data, error } = await supabase
        .from('bookings')
        .insert({
          user_id: payload.userId,
          session_id: payload.session.id,
          student_id: payload.studentId.trim(),
          topic: payload.topic.trim(),
          notes: payload.notes?.trim() || null,
          status: 'confirmed',
        })
        .select(BOOKING_SELECT)
        .single();
      if (error) {
        if (error.code === '23505') throw new Error('You already have a confirmed booking for this session.');
        throw new Error(error.message);
      }
      return mapBookingRow(data as BookingRow, payload.session);
    }

    const bookings = await readLocalBookings();
    const booking: Booking = {
      id: `local-booking-${Date.now()}`,
      sessionId: payload.session.id,
      userId: payload.userId,
      studentId: payload.studentId.trim(),
      topic: payload.topic.trim(),
      notes: payload.notes?.trim() || null,
      status: 'confirmed',
      checkedInAt: null,
      checkInDistanceM: null,
      reminderId: null,
      createdAt: now,
      updatedAt: now,
      session: payload.session,
    };
    await setJSON(STORAGE_KEYS.localBookings, [booking, ...bookings]);
    return booking;
  },

  async updateBooking(
    bookingId: string,
    userId: string,
    patch: Partial<Pick<Booking, 'status' | 'checkedInAt' | 'checkInDistanceM' | 'reminderId'>>,
  ): Promise<Booking> {
    const updatedAt = new Date().toISOString();
    if (supabase) {
      const dbPatch: Record<string, unknown> = { updated_at: updatedAt };
      if (patch.status !== undefined) dbPatch.status = patch.status;
      if (patch.checkedInAt !== undefined) dbPatch.checked_in_at = patch.checkedInAt;
      if (patch.checkInDistanceM !== undefined) dbPatch.check_in_distance_m = patch.checkInDistanceM;
      if (patch.reminderId !== undefined) dbPatch.reminder_id = patch.reminderId;
      const { data, error } = await supabase
        .from('bookings')
        .update(dbPatch)
        .eq('id', bookingId)
        .eq('user_id', userId)
        .select(BOOKING_SELECT)
        .single();
      if (error) throw new Error(error.message);
      return mapBookingRow(data as BookingRow);
    }

    const bookings = await readLocalBookings();
    const index = bookings.findIndex((booking) => booking.id === bookingId && booking.userId === userId);
    if (index === -1) throw new Error('Booking not found.');
    const next: Booking = { ...bookings[index], ...patch, updatedAt };
    const copy = [...bookings];
    copy[index] = next;
    await setJSON(STORAGE_KEYS.localBookings, copy);
    return next;
  },

  async cancelBooking(bookingId: string, userId: string): Promise<Booking> {
    return this.updateBooking(bookingId, userId, { status: 'cancelled' });
  },
};
