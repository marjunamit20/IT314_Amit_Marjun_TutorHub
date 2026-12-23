import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { bookingService } from '../services/bookingService';
import { cancelSessionReminder, scheduleSessionReminder } from '../services/notificationService';
import type { Booking, TutoringSession } from '../types';
import { getBookingBlockMessage } from '../utils/bookingRules';
import { sessionKeys } from './useSessions';

export const bookingKeys = {
  forUser: (userId: string | undefined) => ['bookings', userId] as const,
};

export function useBookings(userId: string | undefined) {
  return useQuery({
    queryKey: bookingKeys.forUser(userId),
    queryFn: () => bookingService.fetchBookings(userId as string),
    enabled: Boolean(userId),
  });
}

export interface CreateBookingArgs {
  session: TutoringSession;
  studentId: string;
  topic: string;
  notes?: string;
  allowConflict?: boolean;
}

export interface CreateBookingResult {
  booking: Booking;
  reminderMessage: string;
}

/**
 * Booking mutations. Creating a booking re-checks duplicates, schedule
 * conflicts, and capacity against the latest cached bookings, then updates
 * "My Bookings" and the session list.
 */
export function useBookingActions(userId: string | undefined) {
  const queryClient = useQueryClient();
  const bookingsKey = bookingKeys.forUser(userId);

  const createBooking = useMutation({
    mutationFn: async (args: CreateBookingArgs): Promise<CreateBookingResult> => {
      if (!userId) throw new Error('You must be logged in to book a session.');
      const existing = queryClient.getQueryData<Booking[]>(bookingsKey) ?? [];

      const blocked = getBookingBlockMessage(args.session, existing);
      const isScheduleConflict = Boolean(blocked?.startsWith('Schedule conflict:'));
      if (blocked && !(args.allowConflict && isScheduleConflict)) throw new Error(blocked);

      let booking = await bookingService.createBooking({
        userId,
        session: args.session,
        studentId: args.studentId,
        topic: args.topic,
        notes: args.notes,
      });

      // A reminder is a convenience: booking still succeeds without it.
      const reminder = await scheduleSessionReminder(booking.id, booking.session);
      let reminderMessage = 'Reminder set 30 minutes before the session.';
      if (reminder.scheduled && reminder.identifier) {
        try {
          booking = await bookingService.updateBooking(booking.id, userId, { reminderId: reminder.identifier });
        } catch {
          // Keep the booking even if saving the reminder ID fails.
        }
      } else {
        reminderMessage = reminder.reason ?? 'Reminder was not scheduled.';
      }
      return { booking, reminderMessage };
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingsKey }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
      ]);
    },
  });

  const cancelBooking = useMutation({
    mutationFn: async (booking: Booking): Promise<Booking> => {
      if (!userId) throw new Error('You must be logged in to cancel a booking.');
      await cancelSessionReminder(booking.reminderId);
      return bookingService.cancelBooking(booking.id, userId);
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: bookingsKey }),
        queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
      ]);
    },
  });

  const checkIn = useMutation({
    mutationFn: async (args: { booking: Booking; distanceM: number }): Promise<Booking> => {
      if (!userId) throw new Error('You must be logged in to check in.');
      return bookingService.updateBooking(args.booking.id, userId, {
        checkedInAt: new Date().toISOString(),
        checkInDistanceM: Math.round(args.distanceM),
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: bookingsKey });
    },
  });

  return { createBooking, cancelBooking, checkIn };
}
