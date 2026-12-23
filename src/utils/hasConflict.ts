import type { TutoringSession } from '../types';
import { doSchedulesOverlap } from './schedule';

/** Returns the first booked session that overlaps the candidate, or null. */
export function hasConflict(
  candidate: Pick<TutoringSession, 'id' | 'dayOfWeek' | 'startTime' | 'endTime'>,
  bookedSessions: Pick<TutoringSession, 'id' | 'dayOfWeek' | 'startTime' | 'endTime'>[],
): Pick<TutoringSession, 'id' | 'dayOfWeek' | 'startTime' | 'endTime'> | null {
  return bookedSessions.find(
    (booked) => booked.id !== candidate.id && doSchedulesOverlap(candidate, booked),
  ) ?? null;
}
