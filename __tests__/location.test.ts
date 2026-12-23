import {
  CHECK_IN_RADIUS_METERS,
  formatDistance,
  haversineDistance,
  isWithinCheckInRadius,
} from '../src/utils/location';
import { SAMPLE_SESSIONS } from '../src/data/sessions';

describe('haversineDistance', () => {
  it('returns 0 for the same point', () => {
    expect(haversineDistance({ latitude: 8.4852, longitude: 124.6475 }, { latitude: 8.4852, longitude: 124.6475 })).toBe(0);
  });

  it('is about 111.2 km for one degree of latitude', () => {
    const distance = haversineDistance({ latitude: 0, longitude: 0 }, { latitude: 1, longitude: 0 });
    expect(distance).toBeGreaterThan(111000);
    expect(distance).toBeLessThan(111500);
  });

  it('is symmetric', () => {
    const a = { latitude: 8.485, longitude: 124.647 };
    const b = { latitude: 8.4865, longitude: 124.6485 };
    expect(haversineDistance(a, b)).toBeCloseTo(haversineDistance(b, a), 6);
  });
});

describe('200 meter check-in radius', () => {
  const room = { latitude: 8.4854, longitude: 124.6479 }; // Library Study Room 2

  it('uses a 200 meter radius', () => {
    expect(CHECK_IN_RADIUS_METERS).toBe(200);
  });

  it('accepts a student about 55 m from the room', () => {
    const student = { latitude: room.latitude + 0.0005, longitude: room.longitude };
    expect(isWithinCheckInRadius(student, room)).toBe(true);
  });

  it('accepts a student exactly at the room', () => {
    expect(isWithinCheckInRadius(room, room)).toBe(true);
  });

  it('rejects a student about 333 m from the room', () => {
    const student = { latitude: room.latitude + 0.003, longitude: room.longitude };
    expect(isWithinCheckInRadius(student, room)).toBe(false);
  });

  it('rejects a student about 365 m away at another building', () => {
    const farPoint = { latitude: room.latitude + 0.0026, longitude: room.longitude + 0.0021 };
    expect(haversineDistance(farPoint, room)).toBeGreaterThan(300);
    expect(isWithinCheckInRadius(farPoint, room)).toBe(false);
  });
});

describe('formatDistance', () => {
  it('shows meters under 1 km', () => {
    expect(formatDistance(54.6)).toBe('55 m');
    expect(formatDistance(200)).toBe('200 m');
  });

  it('shows kilometers at 1 km and above', () => {
    expect(formatDistance(1500)).toBe('1.50 km');
  });
});

describe('sample session coordinates', () => {
  it('has 8 sessions with valid coordinates and schedule', () => {
    expect(SAMPLE_SESSIONS).toHaveLength(8);
    for (const session of SAMPLE_SESSIONS) {
      expect(session.latitude).toBeGreaterThan(-90);
      expect(session.latitude).toBeLessThan(90);
      expect(session.longitude).toBeGreaterThan(-180);
      expect(session.longitude).toBeLessThan(180);
      expect(session.capacity).toBeGreaterThan(0);
      expect(session.enrolled).toBeLessThanOrEqual(session.capacity);
    }
  });
});
