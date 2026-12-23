import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton } from '../components/AppButton';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useBookingActions, useBookings } from '../hooks/useBookings';
import { useSessions } from '../hooks/useSessions';
import { checkInAtSessionRoom } from '../services/locationService';
import { useAuthStore } from '../stores/authStore';
import type { SessionsStackParamList } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { formatDistance } from '../utils/location';
import { formatSessionSchedule } from '../utils/schedule';
import type { Booking, TutoringSession } from '../types';

type Props = NativeStackScreenProps<SessionsStackParamList, 'SessionDetails'>;

function InfoRow({ icon, label, value }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <View style={styles.infoIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.infoTextWrap}>
        <Text style={styles.infoLabel}>{label}</Text>
        <Text style={styles.infoValue}>{value}</Text>
      </View>
    </View>
  );
}

export function SessionDetailsScreen({ navigation, route }: Props) {
  const { sessionId } = route.params;
  const user = useAuthStore((state) => state.user);
  const { data: sessions, isPending, isError, error, refetch } = useSessions();
  const { data: bookings = [] } = useBookings(user?.id);
  const { cancelBooking, checkIn } = useBookingActions(user?.id);
  const [checkingIn, setCheckingIn] = useState(false);

  const session = sessions?.find((item) => item.id === sessionId);

  if (isPending) {
    return (
      <View style={styles.center}>
        <LoadingState message="Loading session details…" />
      </View>
    );
  }
  if (isError) {
    return (
      <View style={styles.center}>
        <ErrorState
          title="Could not load this session"
          message={error instanceof Error ? error.message : 'Please try again.'}
          onRetry={() => void refetch()}
        />
      </View>
    );
  }
  if (!session) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="calendar-clear-outline"
          title="Session not found"
          message="This tutoring session may have been removed."
          actionLabel="Back to sessions"
          onAction={() => navigation.popToTop()}
        />
      </View>
    );
  }

  const seatsLeft = Math.max(0, session.capacity - session.enrolled);
  const isFull = seatsLeft === 0;
  const activeBooking: Booking | undefined = bookings.find(
    (booking) => booking.sessionId === session.id && booking.status === 'confirmed',
  );
  const pastBooking = bookings.find((booking) => booking.sessionId === session.id && booking.status === 'cancelled');

  const runCheckIn = async (booking: Booking, target: TutoringSession) => {
    setCheckingIn(true);
    try {
      const outcome = await checkInAtSessionRoom(target);
      if (outcome.status === 'checked_in') {
        await checkIn.mutateAsync({ booking, distanceM: outcome.distanceM });
        Alert.alert('Checked in!', `You are ${formatDistance(outcome.distanceM)} from ${target.room}. Enjoy the session.`);
      } else {
        Alert.alert('Check-in failed', outcome.message, undefined, { cancelable: true });
      }
    } catch (err) {
      Alert.alert('Check-in failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setCheckingIn(false);
    }
  };

  const confirmCancel = (booking: Booking) => {
    Alert.alert('Cancel booking?', `Your seat for "${session.title}" will be released.`, [
      { text: 'Keep booking', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: () => {
          cancelBooking.mutate(booking, {
            onSuccess: () => Alert.alert('Booking cancelled', 'Your seat has been released and the reminder was removed.'),
            onError: (err) => Alert.alert('Could not cancel', err instanceof Error ? err.message : 'Please try again.'),
          });
        },
      },
    ]);
  };

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card>
          <View style={styles.badgeRow}>
            <Badge label={session.category} />
            <Badge
              label={isFull ? 'Full' : `${seatsLeft} seats left`}
              variant={isFull ? 'danger' : 'success'}
            />
          </View>
          <Text style={styles.title}>{session.title}</Text>
          <Text style={styles.subject}>{session.subject}</Text>

          <View style={styles.tutorRow}>
            <Avatar name={session.tutor.name} size={48} color={session.tutor.avatarColor} />
            <View style={styles.tutorInfo}>
              <Text style={styles.tutorName}>{session.tutor.name}</Text>
              <Text style={styles.tutorDept}>{session.tutor.department} · Peer Tutor</Text>
            </View>
            <View style={styles.rating}>
              <Ionicons name="star" size={14} color={colors.accent} />
              <Text style={styles.ratingText}>{session.tutor.rating.toFixed(1)}</Text>
            </View>
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Schedule & location</Text>
          <InfoRow icon="time-outline" label="Schedule" value={formatSessionSchedule(session)} />
          <InfoRow icon="location-outline" label="Room" value={`${session.room}, ${session.building}`} />
          <InfoRow
            icon="people-outline"
            label="Capacity"
            value={`${session.enrolled} of ${session.capacity} students booked`}
          />
          <View style={styles.capacityTrack}>
            <View
              style={[
                styles.capacityFill,
                { width: `${Math.min(100, Math.round((session.enrolled / Math.max(1, session.capacity)) * 100))}%` },
              ]}
            />
          </View>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>About this session</Text>
          <Text style={styles.description}>{session.description}</Text>
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Check-in</Text>
          <Text style={styles.description}>
            Check in when you arrive at the room. TutorHub uses your location only to confirm that you are within
            200 meters of {session.room}.
          </Text>
        </Card>

        {activeBooking ? (
          <Card style={styles.bookingCard}>
            <View style={styles.bookingHeader}>
              <Text style={styles.cardTitle}>Your booking</Text>
              <Badge label={activeBooking.checkedInAt ? 'Checked in' : 'Confirmed'} variant="success" />
            </View>
            <Text style={styles.bookingLine}>
              <Text style={styles.bookingKey}>Student ID: </Text>
              {activeBooking.studentId}
            </Text>
            <Text style={styles.bookingLine}>
              <Text style={styles.bookingKey}>Topic: </Text>
              {activeBooking.topic}
            </Text>
            {activeBooking.notes ? (
              <Text style={styles.bookingLine}>
                <Text style={styles.bookingKey}>Notes: </Text>
                {activeBooking.notes}
              </Text>
            ) : null}
            {activeBooking.checkedInAt ? (
              <View style={styles.checkedRow}>
                <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                <Text style={styles.checkedText}>
                  Checked in at {new Date(activeBooking.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {activeBooking.checkInDistanceM !== null ? ` · ${activeBooking.checkInDistanceM} m from the room` : ''}
                </Text>
              </View>
            ) : (
              <View style={styles.bookingActions}>
                <AppButton
                  title="Check in now"
                  icon="navigate-outline"
                  onPress={() => void runCheckIn(activeBooking, session)}
                  loading={checkingIn}
                  style={styles.flexButton}
                />
                <AppButton
                  title="Cancel"
                  variant="danger"
                  icon="close-circle-outline"
                  onPress={() => confirmCancel(activeBooking)}
                  loading={cancelBooking.isPending}
                  style={styles.flexButton}
                />
              </View>
            )}
            {activeBooking.checkedInAt ? (
              <AppButton
                title="Cancel booking"
                variant="danger"
                icon="close-circle-outline"
                onPress={() => confirmCancel(activeBooking)}
                loading={cancelBooking.isPending}
                style={styles.cancelWide}
              />
            ) : null}
          </Card>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {activeBooking ? (
          <View style={styles.footerNote}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <Text style={styles.footerNoteText}>You are booked for this session.</Text>
          </View>
        ) : (
          <>
            {pastBooking && !isFull ? (
              <Text style={styles.footerNoteText}>Your previous booking was cancelled. You can book again.</Text>
            ) : null}
            <AppButton
              title={isFull ? 'Session is full' : pastBooking ? 'Book this session again' : 'Book this session'}
              icon="calendar-outline"
              disabled={isFull}
              onPress={() => navigation.navigate('BookSession', { sessionId: session.id })}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  center: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxl,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 28,
  },
  subject: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  tutorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.md,
  },
  tutorInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  tutorName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  tutorDept: {
    fontSize: 12.5,
    color: colors.textMuted,
    marginTop: 2,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  ratingText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: radius.md,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  infoTextWrap: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14.5,
    color: colors.text,
    fontWeight: '600',
    marginTop: 1,
  },
  capacityTrack: {
    height: 7,
    borderRadius: radius.pill,
    backgroundColor: colors.primaryLight,
    overflow: 'hidden',
  },
  capacityFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: radius.pill,
  },
  description: {
    fontSize: 14.5,
    color: colors.textMuted,
    lineHeight: 22,
  },
  bookingCard: {
    borderColor: colors.success,
    borderWidth: 1.5,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  bookingLine: {
    fontSize: 14,
    color: colors.text,
    lineHeight: 21,
    marginBottom: spacing.xs,
  },
  bookingKey: {
    fontWeight: '700',
    color: colors.textMuted,
  },
  bookingActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  flexButton: {
    flex: 1,
    paddingHorizontal: spacing.sm,
  },
  cancelWide: {
    marginTop: spacing.md,
  },
  checkedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  checkedText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.success,
  },
  footer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  footerNoteText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.success,
    textAlign: 'center',
  },
});
