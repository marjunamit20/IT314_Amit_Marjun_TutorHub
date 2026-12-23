import { getBookingBlockMessage } from '../src/utils/bookingRules';
import type { Booking, TutoringSession } from '../src/types';

const session = (overrides: Partial<TutoringSession> = {}): TutoringSession => ({
  id: 's-1',
  title: 'Calculus I',
  subject: 'Calculus I',
  category: 'Mathematics',
  description: '',
  tutor: { id: 't-1', name: 'Prof. Reyes', department: 'Mathematics', rating: 4.9, avatarColor: '#1D3F72' },
  dayOfWeek: 1,
  startTime: '14:00',
  endTime: '16:00',
  room: 'Room 1',
  building: 'Library',
  latitude: 8.485,
  longitude: 124.647,
  capacity: 10,
  enrolled: 5,
  createdAt: '2026-01-10T08:00:00.000Z',
  ...overrides,
});

const bookingFor = (target: TutoringSession, overrides: Partial<Booking> = {}): Booking => ({
  id: `b-${target.id}`,
  sessionId: target.id,
  userId: 'u-1',
  studentId: '2026-00001',
  topic: 'Topic',
  notes: null,
  status: 'confirmed',
  checkedInAt: null,
  checkInDistanceM: null,
  reminderId: null,
  createdAt: '2026-01-10T09:00:00.000Z',
  updatedAt: '2026-01-10T09:00:00.000Z',
  session: target,
  ...overrides,
});

describe('getBookingBlockMessage', () => {
  it('allows a booking with no conflicts', () => {
    expect(getBookingBlockMessage(session(), [])).toBeNull();
  });

  it('blocks duplicate bookings for the same session', () => {
    const target = session();
    expect(getBookingBlockMessage(target, [bookingFor(target)])).toMatch(/already have a confirmed booking/);
  });

  it('blocks a booking that overlaps an existing confirmed booking', () => {
    const existing = session({ id: 's-2', title: 'Physics', dayOfWeek: 1, startTime: '15:00', endTime: '17:00' });
    const message = getBookingBlockMessage(session(), [bookingFor(existing)]);
    expect(message).toMatch(/Schedule conflict/);
    expect(message).toMatch(/Physics/);
  });

  it('allows a booking that overlaps only a cancelled booking', () => {
    const existing = session({ id: 's-2', title: 'Physics', dayOfWeek: 1, startTime: '15:00', endTime: '17:00' });
    expect(getBookingBlockMessage(session(), [bookingFor(existing, { status: 'cancelled' })])).toBeNull();
  });

  it('allows re-booking a session after cancelling it', () => {
    const target = session();
    expect(getBookingBlockMessage(target, [bookingFor(target, { status: 'cancelled' })])).toBeNull();
  });

  it('blocks a booking for a full session', () => {
    expect(getBookingBlockMessage(session({ enrolled: 10, capacity: 10 }), [])).toMatch(/already full/);
  });

  it('reports duplicate before conflict', () => {
    const target = session();
    const overlapping = session({ id: 's-2', title: 'Physics', dayOfWeek: 1, startTime: '15:00', endTime: '17:00' });
    expect(getBookingBlockMessage(target, [bookingFor(target), bookingFor(overlapping)])).toMatch(/already have/);
  });
});
