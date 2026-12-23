import {
  DAY_NAMES,
  doSchedulesOverlap,
  findConflictingBooking,
  formatSessionSchedule,
  formatTime,
  getNextOccurrence,
  hasDuplicateBooking,
  timeToMinutes,
} from '../src/utils/schedule';
import type { Booking, TutoringSession } from '../src/types';

const makeSession = (overrides: Partial<TutoringSession> = {}): TutoringSession => ({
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

const makeBooking = (session: TutoringSession, overrides: Partial<Booking> = {}): Booking => ({
  id: `b-${session.id}`,
  sessionId: session.id,
  userId: 'u-1',
  studentId: '2026-00001',
  topic: 'Derivatives',
  notes: null,
  status: 'confirmed',
  checkedInAt: null,
  checkInDistanceM: null,
  reminderId: null,
  createdAt: '2026-01-10T09:00:00.000Z',
  updatedAt: '2026-01-10T09:00:00.000Z',
  session,
  ...overrides,
});

describe('time helpers', () => {
  it('converts HH:mm to minutes after midnight', () => {
    expect(timeToMinutes('00:00')).toBe(0);
    expect(timeToMinutes('09:30')).toBe(570);
    expect(timeToMinutes('23:59')).toBe(1439);
  });

  it('returns NaN for invalid times', () => {
    expect(timeToMinutes('24:00')).toBeNaN();
    expect(timeToMinutes('12:60')).toBeNaN();
    expect(timeToMinutes('noon')).toBeNaN();
  });

  it('formats 24-hour times as 12-hour times', () => {
    expect(formatTime('14:00')).toBe('2:00 PM');
    expect(formatTime('09:05')).toBe('9:05 AM');
    expect(formatTime('12:30')).toBe('12:30 PM');
    expect(formatTime('00:15')).toBe('12:15 AM');
  });

  it('formats a session schedule with day and time range', () => {
    expect(formatSessionSchedule({ dayOfWeek: 1, startTime: '14:00', endTime: '16:00' })).toBe(
      'Monday · 2:00 PM – 4:00 PM',
    );
    expect(DAY_NAMES).toHaveLength(7);
  });
});

describe('doSchedulesOverlap', () => {
  it('detects overlapping sessions on the same day', () => {
    const a = { dayOfWeek: 2, startTime: '10:00', endTime: '12:00' };
    const b = { dayOfWeek: 2, startTime: '11:00', endTime: '13:00' };
    expect(doSchedulesOverlap(a, b)).toBe(true);
  });

  it('detects one session fully inside another', () => {
    const a = { dayOfWeek: 3, startTime: '09:00', endTime: '17:00' };
    const b = { dayOfWeek: 3, startTime: '10:00', endTime: '11:00' };
    expect(doSchedulesOverlap(a, b)).toBe(true);
  });

  it('does not treat touching times as a conflict', () => {
    const a = { dayOfWeek: 2, startTime: '10:00', endTime: '12:00' };
    const b = { dayOfWeek: 2, startTime: '12:00', endTime: '14:00' };
    expect(doSchedulesOverlap(a, b)).toBe(false);
  });

  it('does not conflict on different days', () => {
    const a = { dayOfWeek: 1, startTime: '14:00', endTime: '16:00' };
    const b = { dayOfWeek: 2, startTime: '14:00', endTime: '16:00' };
    expect(doSchedulesOverlap(a, b)).toBe(false);
  });

  it('returns false for invalid time strings', () => {
    const a = { dayOfWeek: 1, startTime: 'bad', endTime: '16:00' };
    const b = { dayOfWeek: 1, startTime: '14:00', endTime: '16:00' };
    expect(doSchedulesOverlap(a, b)).toBe(false);
  });
});

describe('findConflictingBooking', () => {
  const candidate = makeSession({ id: 'candidate', dayOfWeek: 2, startTime: '15:00', endTime: '17:00' });
  const existingSession = makeSession({ id: 'existing', dayOfWeek: 2, startTime: '14:00', endTime: '16:00' });

  it('finds a confirmed booking whose session overlaps', () => {
    const conflict = findConflictingBooking(candidate, [makeBooking(existingSession)]);
    expect(conflict?.sessionId).toBe('existing');
  });

  it('ignores cancelled bookings', () => {
    const cancelled = makeBooking(existingSession, { status: 'cancelled' });
    expect(findConflictingBooking(candidate, [cancelled])).toBeUndefined();
  });

  it('ignores a booking for the same session (handled as duplicate)', () => {
    const same = makeBooking(makeSession({ id: 'candidate', dayOfWeek: 2, startTime: '15:00', endTime: '17:00' }));
    expect(findConflictingBooking(candidate, [same])).toBeUndefined();
  });

  it('ignores non-overlapping bookings', () => {
    const other = makeSession({ id: 'other', dayOfWeek: 2, startTime: '17:00', endTime: '19:00' });
    expect(findConflictingBooking(candidate, [makeBooking(other)])).toBeUndefined();
  });
});

describe('hasDuplicateBooking', () => {
  const session = makeSession({ id: 's-1' });

  it('is true for a confirmed booking of the same session', () => {
    expect(hasDuplicateBooking('s-1', [makeBooking(session)])).toBe(true);
  });

  it('is false when the earlier booking was cancelled', () => {
    expect(hasDuplicateBooking('s-1', [makeBooking(session, { status: 'cancelled' })])).toBe(false);
  });

  it('is false for another session', () => {
    expect(hasDuplicateBooking('s-2', [makeBooking(session)])).toBe(false);
  });
});

describe('getNextOccurrence', () => {
  it('returns today when the session is later today', () => {
    const wednesdayMorning = new Date(2026, 0, 14, 9, 0, 0); // Wed Jan 14, 2026
    const next = getNextOccurrence({ dayOfWeek: 3, startTime: '13:00' }, wednesdayMorning);
    expect(next.getFullYear()).toBe(2026);
    expect(next.getMonth()).toBe(0);
    expect(next.getDate()).toBe(14);
    expect(next.getHours()).toBe(13);
  });

  it('returns next week when today is the session day but the time has passed', () => {
    const wednesdayAfternoon = new Date(2026, 0, 14, 15, 0, 0);
    const next = getNextOccurrence({ dayOfWeek: 3, startTime: '13:00' }, wednesdayAfternoon);
    expect(next.getDate()).toBe(21);
    expect(next.getHours()).toBe(13);
  });

  it('returns the coming Monday when called on a Wednesday', () => {
    const wednesday = new Date(2026, 0, 14, 9, 0, 0);
    const next = getNextOccurrence({ dayOfWeek: 1, startTime: '14:30' }, wednesday);
    expect(next.getDay()).toBe(1);
    expect(next.getDate()).toBe(19);
    expect(next.getHours()).toBe(14);
    expect(next.getMinutes()).toBe(30);
  });
});
