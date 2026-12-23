import type { Booking, TutoringSession } from '../types';
import { findConflictingBooking, formatSessionSchedule, hasDuplicateBooking } from './schedule';

export type BookingCandidate = Pick<
  TutoringSession,
  'id' | 'title' | 'dayOfWeek' | 'startTime' | 'endTime' | 'enrolled' | 'capacity'
>;

export type BookingSummary = Pick<Booking, 'sessionId' | 'status' | 'session'>;

/**
 * Returns a human-readable reason why a booking is not allowed,
 * or null when the booking is allowed.
 * Order: duplicate -> schedule conflict -> session full.
 */
export function getBookingBlockMessage(
  candidate: BookingCandidate,
  bookings: BookingSummary[],
): string | null {
  if (hasDuplicateBooking(candidate.id, bookings)) {
    return 'You already have a confirmed booking for this session.';
  }
  const conflict = findConflictingBooking(candidate, bookings);
  if (conflict) {
    return `Schedule conflict: "${conflict.session.title}" (${formatSessionSchedule(conflict.session)}) overlaps with this session.`;
  }
  if (candidate.enrolled >= candidate.capacity) {
    return 'This session is already full. Please choose another session.';
  }
  return null;
}
