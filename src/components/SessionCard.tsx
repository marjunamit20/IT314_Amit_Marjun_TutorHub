import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import type { TutoringSession } from '../types';
import { colors, radius, spacing } from '../theme';
import { formatSessionSchedule } from '../utils/schedule';
import { Badge } from './Badge';
interface Props { session: TutoringSession; booked?: boolean; conflict?: boolean; onPress: (session: TutoringSession) => void; }
function SessionCardComponent({ session, booked = false, conflict = false, onPress }: Props) {
  const initial = session.subject.trim().charAt(0).toUpperCase() || '?';
  return <Pressable testID={`session-card-${session.id}`} onPress={() => onPress(session)} accessibilityRole="button" accessibilityLabel={`${session.subject} by ${session.tutor.name}`} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
    <View style={styles.topRow}>
      <View style={styles.subjectRow}><View style={[styles.initial, { backgroundColor: session.tutor.avatarColor || colors.primary }]}><Text style={styles.initialText}>{initial}</Text></View><View style={styles.heading}><Text style={styles.subject} numberOfLines={1}>{session.subject}</Text><Text style={styles.tutor} numberOfLines={1}>{session.tutor.name}</Text></View></View>
      <View style={styles.badges}>{booked ? <Badge label="Booked" variant="success" /> : null}{conflict ? <Badge label="Conflict" variant="danger" /> : null}</View>
    </View>
    <View style={styles.meta}><Badge label={session.category} /><Text style={styles.schedule}>{formatSessionSchedule(session)}</Text></View>
    <Text style={styles.description} numberOfLines={2}>{session.description}</Text>
    <Text style={styles.room} numberOfLines={1}>{session.room} · {session.building}</Text>
  </Pressable>;
}
export const SessionCard = React.memo(SessionCardComponent);
const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: spacing.lg, borderWidth: 1, borderColor: colors.border, ...Platform.select({ ios: { shadowColor: '#0F172A', shadowOpacity: 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } }, android: { elevation: 2 }, default: {} }) },
  pressed: { opacity: 0.9, transform: [{ scale: 0.995 }] }, topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }, subjectRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm }, initial: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' }, initialText: { color: colors.white, fontSize: 18, fontWeight: '800' }, heading: { flex: 1 }, subject: { color: colors.text, fontSize: 16, fontWeight: '800' }, tutor: { color: colors.textMuted, fontSize: 12, marginTop: 2 }, badges: { alignItems: 'flex-end', gap: 4 }, meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.md, flexWrap: 'wrap' }, schedule: { color: colors.textMuted, fontSize: 12, flexShrink: 1 }, description: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: spacing.sm }, room: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm }
});
