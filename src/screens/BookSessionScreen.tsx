import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { NavigationProp } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { Badge } from '../components/Badge';
import { Card } from '../components/Card';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { useBookingActions, useBookings } from '../hooks/useBookings';
import { useProfile } from '../hooks/useProfile';
import { useSessions } from '../hooks/useSessions';
import { useAuthStore } from '../stores/authStore';
import { useBookingDraftStore } from '../stores/bookingDraftStore';
import type { MainTabParamList, SessionsStackParamList } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { findConflictingBooking, formatSessionSchedule, hasDuplicateBooking } from '../utils/schedule';
import {
  hasErrors,
  validateBookingForm,
  type BookingForm,
  type FieldErrors,
} from '../utils/validation';

type Props = NativeStackScreenProps<SessionsStackParamList, 'BookSession'>;

export function BookSessionScreen({ navigation, route }: Props) {
  const { sessionId } = route.params;
  const user = useAuthStore((state) => state.user);
  const { data: sessions, isPending, isError, error, refetch } = useSessions();
  const { data: bookings = [] } = useBookings(user?.id);
  const { data: profile } = useProfile(user);
  const { createBooking } = useBookingActions(user?.id);

  const topic = useBookingDraftStore((state) => state.topic);
  const notes = useBookingDraftStore((state) => state.notes);
  const setTopic = useBookingDraftStore((state) => state.setTopic);
  const setNotes = useBookingDraftStore((state) => state.setNotes);
  const clearDraft = useBookingDraftStore((state) => state.clearDraft);

  const [studentId, setStudentId] = useState(user?.studentId ?? '');
  const [errors, setErrors] = useState<FieldErrors<'studentId' | 'topic' | 'notes'>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Prefill the student ID from the profile once it loads.
  useEffect(() => {
    if (!studentId && profile?.studentId) setStudentId(profile.studentId);
  }, [profile?.studentId, studentId]);

  const session = sessions?.find((item) => item.id === sessionId);

  if (isPending) {
    return (
      <View style={styles.center}>
        <LoadingState message="Preparing booking form…" />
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
  if (!session || !user) {
    return (
      <View style={styles.center}>
        <EmptyState
          icon="calendar-clear-outline"
          title="Session not found"
          message="Go back and choose another tutoring session."
          actionLabel="Back to sessions"
          onAction={() => navigation.popToTop()}
        />
      </View>
    );
  }

  const duplicate = hasDuplicateBooking(session.id, bookings);
  const conflict = findConflictingBooking(session, bookings);
  const isFull = session.enrolled >= session.capacity;
  const blocked = duplicate || isFull;

  const updateStudentId = (value: string) => {
    setStudentId(value);
    if (errors.studentId) setErrors((prev) => ({ ...prev, studentId: undefined }));
  };
  const updateTopic = (value: string) => {
    setTopic(value);
    if (errors.topic) setErrors((prev) => ({ ...prev, topic: undefined }));
  };
  const updateNotes = (value: string) => {
    setNotes(value);
    if (errors.notes) setErrors((prev) => ({ ...prev, notes: undefined }));
  };

  const handleSubmit = async () => {
    setSubmitError(null);
    const form: BookingForm = { studentId, topic, notes };
    const nextErrors = validateBookingForm(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors) || blocked) return;

    try {
      const result = await createBooking.mutateAsync({
        session,
        studentId: form.studentId,
        topic: form.topic,
        notes: form.notes,
        allowConflict: Boolean(conflict),
      });
      clearDraft();
      Alert.alert(
        'Booking confirmed',
        `${session.title}\n${formatSessionSchedule(session)}\n${session.room}\n\n${result.reminderMessage}`,
        [
          { text: 'OK', onPress: () => navigation.popToTop() },
          {
            text: 'View my bookings',
            onPress: () => {
              navigation.popToTop();
              navigation.getParent<NavigationProp<MainTabParamList>>()?.navigate('MyBookingsTab');
            },
          },
        ],
      );
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Booking failed. Please try again.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
    >
      <ScrollView
        style={styles.root}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Card>
          <View style={styles.summaryTop}>
            <Badge label={session.category} />
            <Text style={styles.summarySeats}>
              {Math.max(0, session.capacity - session.enrolled)} seats left
            </Text>
          </View>
          <Text style={styles.sessionTitle}>{session.title}</Text>
          <View style={styles.summaryRow}>
            <Ionicons name="person-outline" size={16} color={colors.textMuted} />
            <Text style={styles.summaryText}>
              {session.tutor.name} · {session.tutor.department}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Ionicons name="time-outline" size={16} color={colors.textMuted} />
            <Text style={styles.summaryText}>{formatSessionSchedule(session)}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Ionicons name="location-outline" size={16} color={colors.textMuted} />
            <Text style={styles.summaryText}>
              {session.room}, {session.building}
            </Text>
          </View>
        </Card>

        {duplicate ? (
          <View style={[styles.notice, styles.noticeError]}>
            <Ionicons name="information-circle-outline" size={20} color={colors.danger} />
            <Text style={styles.noticeErrorText}>
              You already have a confirmed booking for this session. Manage it in My Bookings.
            </Text>
          </View>
        ) : conflict ? (
          <View style={[styles.notice, styles.noticeError]}>
            <Ionicons name="warning-outline" size={20} color={colors.danger} />
            <Text style={styles.noticeErrorText}>
              Schedule conflict with “{conflict.session.title}” ({formatSessionSchedule(conflict.session)}). You may continue by choosing Book anyway, or go back and choose another session.
            </Text>
          </View>
        ) : isFull ? (
          <View style={[styles.notice, styles.noticeError]}>
            <Ionicons name="warning-outline" size={20} color={colors.danger} />
            <Text style={styles.noticeErrorText}>This session is full. Please choose another session.</Text>
          </View>
        ) : null}

        <Card>
          <Text style={styles.formTitle}>Booking details</Text>
          <AppInput
            label="Student ID"
            icon="card-outline"
            placeholder="0123456789"
            keyboardType="number-pad"
            maxLength={10}
            value={studentId}
            onChangeText={updateStudentId}
            error={errors.studentId}
            autoCapitalize="characters"
            autoCorrect={false}
            required
          />
          <AppInput
            label="Topic to focus on"
            icon="book-outline"
            placeholder="e.g. Chain rule and related rates"
            value={topic}
            onChangeText={updateTopic}
            error={errors.topic}
            hint="Tell your tutor what you want to practice."
            maxLength={120}
            required
          />
          <AppInput
            label="Notes for the tutor (optional)"
            placeholder="Anything else your tutor should know?"
            value={notes}
            onChangeText={updateNotes}
            error={errors.notes}
            multiline
            maxLength={500}
            containerStyle={styles.lastInput}
          />

          {submitError ? (
            <View style={[styles.notice, styles.noticeError, styles.submitError]}>
              <Ionicons name="alert-circle-outline" size={20} color={colors.danger} />
              <Text style={styles.noticeErrorText}>{submitError}</Text>
            </View>
          ) : null}

          <View style={[styles.notice, styles.noticeInfo]}>
            <Ionicons name="notifications-outline" size={20} color={colors.info} />
            <Text style={styles.noticeInfoText}>
              TutorHub will schedule a local reminder 30 minutes before the session if notifications are allowed.
            </Text>
          </View>

          <AppButton
            title={duplicate ? 'Already booked' : isFull ? 'Session is full' : conflict ? 'Book anyway' : 'Confirm booking'}
            icon="checkmark-circle-outline"
            onPress={() => void handleSubmit()}
            loading={createBooking.isPending}
            disabled={blocked}
          />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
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
    paddingBottom: spacing.xxxl,
  },
  summaryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  summarySeats: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.success,
  },
  sessionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  summaryText: {
    flex: 1,
    fontSize: 13.5,
    color: colors.textMuted,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  lastInput: {
    marginBottom: spacing.sm,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
  },
  noticeError: {
    backgroundColor: colors.dangerLight,
    borderColor: '#F2C4CA',
  },
  noticeErrorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
    lineHeight: 19,
  },
  noticeInfo: {
    backgroundColor: colors.infoLight,
    borderColor: '#C9DAFB',
    marginBottom: spacing.lg,
  },
  noticeInfoText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.info,
    lineHeight: 18,
  },
  submitError: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
});
