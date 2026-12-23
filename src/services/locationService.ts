import * as Location from 'expo-location';
import type { TutoringSession } from '../types';
import { CHECK_IN_RADIUS_METERS, formatDistance, haversineDistance, type Coordinates } from '../utils/location';

export type CheckInOutcome =
  | { status: 'checked_in'; distanceM: number }
  | { status: 'too_far'; distanceM: number; message: string }
  | { status: 'denied'; message: string }
  | { status: 'error'; message: string };

export interface LocationResult {
  status: 'granted' | 'denied' | 'error';
  coords?: Coordinates;
  message?: string;
}

/** Ask for foreground location permission and get the current position. */
export async function getCurrentCoordinates(): Promise<LocationResult> {
  try {
    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      return {
        status: 'denied',
        message: 'Location permission is needed to check in. Enable it in your device settings and try again.',
      };
    }
    const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return {
      status: 'granted',
      coords: { latitude: position.coords.latitude, longitude: position.coords.longitude },
    };
  } catch {
    return {
      status: 'error',
      message: 'Could not read your location. Make sure location services are on and try again.',
    };
  }
}

/** Check in only when the student is within 200 meters of the tutoring room. */
export async function checkInAtSessionRoom(
  session: Pick<TutoringSession, 'latitude' | 'longitude' | 'room'>,
): Promise<CheckInOutcome> {
  const location = await getCurrentCoordinates();
  if (location.status === 'denied') {
    return { status: 'denied', message: location.message ?? 'Location permission denied.' };
  }
  if (location.status !== 'granted' || !location.coords) {
    return { status: 'error', message: location.message ?? 'Location unavailable.' };
  }
  const distanceM = haversineDistance(location.coords, {
    latitude: session.latitude,
    longitude: session.longitude,
  });
  if (distanceM <= CHECK_IN_RADIUS_METERS) {
    return { status: 'checked_in', distanceM };
  }
  return {
    status: 'too_far',
    distanceM,
    message: `You are ${formatDistance(distanceM)} away from ${session.room}. Move within ${CHECK_IN_RADIUS_METERS} m of the room to check in.`,
  };
}
