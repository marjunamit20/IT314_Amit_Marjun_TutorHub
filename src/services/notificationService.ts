import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { TutoringSession } from '../types';
import { formatTime, getNextOccurrence } from '../utils/schedule';

const CHANNEL_ID = 'session-reminders';
const REMINDER_MINUTES_BEFORE = 30;

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export function reminderIdentifier(bookingId: string): string {
  return `booking-${bookingId}`;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Session reminders',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  } catch {
    // Channel setup can fail in Expo Go on newer Android versions; reminders
    // are simply skipped in that case.
  }
}

/**
 * Request permission to show notifications. Returns false when the user
 * denies permission or the device does not support notifications.
 */
export async function ensureNotificationPermission(): Promise<boolean> {
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  } catch {
    return false;
  }
}

export interface ReminderResult {
  scheduled: boolean;
  identifier: string | null;
  reason?: string;
}

/**
 * Schedule a local reminder 30 minutes before the next occurrence of a
 * session. Returns scheduled=false with a reason when it cannot be scheduled.
 */
export async function scheduleSessionReminder(bookingId: string, session: TutoringSession): Promise<ReminderResult> {
  const start = getNextOccurrence(session);
  const remindAt = new Date(start.getTime() - REMINDER_MINUTES_BEFORE * 60 * 1000);
  if (remindAt.getTime() <= Date.now()) {
    return { scheduled: false, identifier: null, reason: 'The next session starts too soon for a reminder.' };
  }

  const granted = await ensureNotificationPermission();
  if (!granted) {
    return { scheduled: false, identifier: null, reason: 'Notification permission was not granted.' };
  }

  await ensureAndroidChannel();
  try {
    const identifier = reminderIdentifier(bookingId);
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'TutorHub session reminder',
        body: `${session.title} starts at ${formatTime(session.startTime)} in ${session.room}.`,
        sound: 'default',
        data: { sessionId: session.id, bookingId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: remindAt,
        channelId: CHANNEL_ID,
      },
    });
    return { scheduled: true, identifier };
  } catch {
    return { scheduled: false, identifier: null, reason: 'Reminders are not available on this device.' };
  }
}

export async function cancelSessionReminder(identifier: string | null): Promise<void> {
  if (!identifier) return;
  try {
    await Notifications.cancelScheduledNotificationAsync(identifier);
  } catch {
    // Already fired or not available; nothing else to do.
  }
}
