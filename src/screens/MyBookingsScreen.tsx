import React, { useCallback, useState } from 'react';
import { Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, type NavigationProp } from '@react-navigation/native';
import { AppButton } from '../components/AppButton';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useBookingActions, useBookings } from '../hooks/useBookings';
import { checkInAtSessionRoom } from '../services/locationService';
import { useAuthStore } from '../stores/authStore';
import type { MainTabParamList } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import type { Booking } from '../types';
import { formatDistance } from '../utils/location';
import { formatSessionSchedule } from '../utils/schedule';

const STATUS_LABEL: Record<Booking['status'], string> = {
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

const STATUS_VARIANT: Record<Booking['status'], 'success' | 'danger' | 'neutral'> = {
  confirmed: 'success',
  cancelled: 'danger',
  completed: 'neutral',
};

interface BookingCardProps {
  booking: Booking;
  busy: boolean;
  onCheckIn: (booking: Booking) => void;
  onCancel: (booking: Booking) => void;
  onView: (booking: Booking) => void;
}

/** Memoized so unchanged booking rows do not re-render when another row changes. */
const BookingCard = React.memo(function BookingCard({
  booking,
  busy,
  onCheckIn,
  onCancel,
  onView,
}: BookingCardProps) {
  const checkedIn = Boolean(booking.checkedInAt);
  return (
    <Card style={[styles.card, booking.status === 'cancelled' && styles.cardCancelled]}>
      <View style={styles.topRow}>
        <Badge label={STATUS_LABEL[booking.status]} variant={STATUS_VARIANT[booking.status]} />
        {booking.status === 'confirmed' ? (
          <Badge label={checkedIn ? 'Checked in' : 'Not checked in'} variant={checkedIn ? 'info' : 'neutral'} />
        ) : null}
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {booking.session.title}
      </Text>
      <Text style={styles.tutor}>
        {booking.session.tutor.name} · {booking.session.subject}
      </Text>

      <View style={styles.metaRow}>
        <Ionicons name="time-outline" size={15} color={colors.textMuted} />
        <Text style={styles.metaText}>{formatSessionSchedule(booking.session)}</Text>
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="location-outline" size={15} color={colors.textMuted} />
        <Text style={styles.metaText}>
          {booking.session.room}, {booking.session.building}
        </Text>
      </View>
      <View style={styles.metaRow}>
        <Ionicons name="bookmark-outline" size={15} color={colors.textMuted} />
        <Text style={styles.metaText}>
          Topic: {booking.topic} · ID: {booking.studentId}
        </Text>
      </View>

      {checkedIn && booking.status === 'confirmed' ? (
        <View style={styles.checkedRow}>
          <Ionicons name="checkmark-circle" size={17} color={colors.success} />
          <Text style={styles.checkedText}>
            Checked in at{' '}
            {new Date(booking.checkedInAt as string).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            {booking.checkInDistanceM !== null ? ` · ${formatDistance(booking.checkInDistanceM)} from the room` : ''}
          </Text>
        </View>
      ) : null}

      {booking.status === 'confirmed' ? (
        <View style={styles.actions}>
          {!checkedIn ? (
            <AppButton
              title="Check in"
              icon="navigate-outline"
              onPress={() => onCheckIn(booking)}
              loading={busy}
              style={styles.actionButton}
            />
          ) : null}
          <AppButton
            title="Cancel"
            variant="outline"
            onPress={() => onCancel(booking)}
            disabled={busy}
            style={styles.actionButton}
          />
        </View>
      ) : booking.status === 'cancelled' ? (
        <View style={styles.actions}>
          <AppButton
            title="View session"
            variant="ghost"
            icon="arrow-forward-outline"
            onPress={() => onView(booking)}
            style={styles.actionButton}
          />
        </View>
      ) : null}
    </Card>
  );
});

export function MyBookingsScreen() {
  const navigation = useNavigation<NavigationProp<MainTabParamList>>();
  const user = useAuthStore((state) => state.user);
  const { data: bookings = [], isPending, isError, error, refetch, isRefetching } = useBookings(user?.id);
  const { cancelBooking, checkIn } = useBookingActions(user?.id);
  const checkInAsync = checkIn.mutateAsync;
  const [checkingInId, setCheckingInId] = useState<string | null>(null);

  const goToSessions = useCallback(() => {
    navigation.navigate('SessionsTab', { screen: 'SessionsList' });
  }, [navigation]);

  const handleCheckIn = useCallback(
    async (booking: Booking) => {
      setCheckingInId(booking.id);
      try {
        const outcome = await checkInAtSessionRoom(booking.session);
        if (outcome.status === 'checked_in') {
          await checkInAsync({ booking, distanceM: outcome.distanceM });
          Alert.alert(
            'Checked in!',
            `You are ${formatDistance(outcome.distanceM)} from ${booking.session.room}. Enjoy the session.`,
          );
        } else {
          Alert.alert('Check-in failed', outcome.message);
        }
      } catch (err) {
        Alert.alert('Check-in failed', err instanceof Error ? err.message : 'Please try again.');
      } finally {
        setCheckingInId(null);
      }
    },
    [checkInAsync],
  );

  const handleCancel = useCallback(
    (booking: Booking) => {
      Alert.alert('Cancel booking?', `Your seat for "${booking.session.title}" will be released.`, [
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
    },
    [cancelBooking],
  );

  const handleView = useCallback(
    (booking: Booking) => {
      navigation.navigate('SessionsTab', {
        screen: 'SessionDetails',
        params: { sessionId: booking.sessionId },
      });
    },
    [navigation],
  );

  const renderItem = useCallback(
    ({ item }: { item: Booking }) => (
      <BookingCard
        booking={item}
        busy={checkingInId === item.id || cancelBooking.isPending}
        onCheckIn={(booking) => void handleCheckIn(booking)}
        onCancel={handleCancel}
        onView={handleView}
      />
    ),
    [cancelBooking.isPending, checkingInId, handleCancel, handleCheckIn, handleView],
  );

  const confirmedCount = bookings.filter((booking) => booking.status === 'confirmed').length;

  const header = (
    <View style={styles.header}>
      <Text style={styles.heading}>My Bookings</Text>
      <Text style={styles.subheading}>
        {bookings.length === 0
          ? 'Your booked tutoring sessions will appear here.'
          : `${confirmedCount} confirmed · ${bookings.length} total`}
      </Text>
    </View>
  );

  const empty = () => {
    if (isPending) return <LoadingState message="Loading your bookings…" />;
    if (isError) {
      return (
        <ErrorState
          title="Could not load bookings"
          message={error instanceof Error ? error.message : 'Please check your connection and try again.'}
          onRetry={() => void refetch()}
        />
      );
    }
    return (
      <EmptyState
        icon="calendar-outline"
        title="No bookings yet"
        message="Browse tutoring sessions and book one that fits your schedule."
        actionLabel="Browse sessions"
        onAction={goToSessions}
      />
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={bookings}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={[styles.listContent, bookings.length === 0 && styles.listContentEmpty]}
        ItemSeparatorComponent={Separator}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
      />
    </SafeAreaView>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingBottom: spacing.xxxl,
  },
  listContentEmpty: {
    flexGrow: 1,
  },
  header: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  subheading: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  card: {
    marginHorizontal: spacing.xl,
  },
  cardCancelled: {
    opacity: 0.82,
  },
  topRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 22,
  },
  tutor: {
    fontSize: 13,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginBottom: spacing.xs + 1,
  },
  metaText: {
    flex: 1,
    fontSize: 13,
    color: colors.textMuted,
  },
  checkedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    backgroundColor: colors.successLight,
    padding: spacing.sm,
    borderRadius: radius.sm,
  },
  checkedText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: colors.success,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  actionButton: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    minHeight: 44,
  },
  separator: {
    height: spacing.md + 2,
  },
});
