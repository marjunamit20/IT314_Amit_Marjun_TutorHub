import { hasConflict } from '../src/utils/hasConflict';

const candidate = { id: 'new', dayOfWeek: 1, startTime: '15:00', endTime: '16:30' };
const booked = { id: 'old', dayOfWeek: 1, startTime: '15:30', endTime: '17:00' };

describe('hasConflict', () => {
  it('returns the first overlapping session', () => {
    expect(hasConflict(candidate, [booked])).toEqual(booked);
  });
  it('does not treat touching times as a conflict', () => {
    expect(hasConflict(candidate, [{ ...booked, startTime: '16:30', endTime: '17:30' }])).toBeNull();
  });
  it('does not treat different days as a conflict', () => {
    expect(hasConflict(candidate, [{ ...booked, dayOfWeek: 2 }])).toBeNull();
  });
  it('returns null for an empty list', () => {
    expect(hasConflict(candidate, [])).toBeNull();
  });
});
