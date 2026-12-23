import AsyncStorage from '@react-native-async-storage/async-storage';
import { bookingService } from '../src/services/bookingService';
import { sessionService } from '../src/services/sessionService';
import { SAMPLE_SESSIONS } from '../src/data/sessions';

const session = SAMPLE_SESSIONS[0];
const payload = {
  userId: 'u-test',
  session,
  studentId: '2026-00123',
  topic: 'Derivatives',
  notes: '  Bring module exercises  ',
};

async function enrolledFor(sessionId: string): Promise<number> {
  const sessions = await sessionService.fetchSessions();
  const found = sessions.find((item) => item.id === sessionId);
  if (!found) throw new Error('Session missing from sample data');
  return found.enrolled;
}

describe('bookingService (local mode)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('creates a confirmed booking and lists it only for its owner', async () => {
    const created = await bookingService.createBooking(payload);
    expect(created.id).toMatch(/^local-booking-/);
    expect(created.status).toBe('confirmed');
    expect(created.topic).toBe('Derivatives');
    expect(created.notes).toBe('Bring module exercises');
    expect(created.checkedInAt).toBeNull();
    expect(created.session.title).toBe(session.title);

    const mine = await bookingService.fetchBookings('u-test');
    expect(mine).toHaveLength(1);
    expect(mine[0].id).toBe(created.id);
    expect(await bookingService.fetchBookings('another-user')).toHaveLength(0);
  });

  it('cancels a booking and keeps it in the history', async () => {
    const created = await bookingService.createBooking(payload);
    const cancelled = await bookingService.cancelBooking(created.id, 'u-test');
    expect(cancelled.status).toBe('cancelled');

    const list = await bookingService.fetchBookings('u-test');
    expect(list).toHaveLength(1);
    expect(list[0].status).toBe('cancelled');
  });

  it('does not let another user cancel the booking', async () => {
    const created = await bookingService.createBooking(payload);
    await expect(bookingService.cancelBooking(created.id, 'another-user')).rejects.toThrow('Booking not found.');
    expect((await bookingService.fetchBookings('u-test'))[0].status).toBe('confirmed');
  });

  it('increases the session enrolled count while confirmed and restores it on cancel', async () => {
    const before = await enrolledFor(session.id);
    const created = await bookingService.createBooking(payload);
    expect(await enrolledFor(session.id)).toBe(before + 1);

    await bookingService.cancelBooking(created.id, 'u-test');
    expect(await enrolledFor(session.id)).toBe(before);
  });

  it('saves check-in time and distance', async () => {
    const created = await bookingService.createBooking(payload);
    const updated = await bookingService.updateBooking(created.id, 'u-test', {
      checkedInAt: '2026-01-12T14:05:00.000Z',
      checkInDistanceM: 42,
    });
    expect(updated.checkedInAt).toBe('2026-01-12T14:05:00.000Z');
    expect(updated.checkInDistanceM).toBe(42);

    const list = await bookingService.fetchBookings('u-test');
    expect(list[0].checkInDistanceM).toBe(42);
  });
});
