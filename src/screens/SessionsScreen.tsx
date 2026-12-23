import React, { useCallback } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { NavigationProp } from '@react-navigation/native';
import { Avatar } from '../components/Avatar';
import { CategoryFilter } from '../components/CategoryFilter';
import { SearchBar } from '../components/SearchBar';
import { SessionCard } from '../components/SessionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/StateViews';
import { ALL_CATEGORY } from '../data/sessions';
import { filterSessions, useSessions } from '../hooks/useSessions';
import { useAuthStore } from '../stores/authStore';
import { useBookings } from '../hooks/useBookings';
import { findConflictingBooking } from '../utils/schedule';
import { useFilterStore } from '../stores/filterStore';
import type { MainTabParamList, SessionsStackParamList } from '../navigation/types';
import { colors, spacing, typography } from '../theme';
import type { TutoringSession } from '../types';

type Props = NativeStackScreenProps<SessionsStackParamList, 'SessionsList'>;

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function SessionsScreen({ navigation }: Props) {
  const user = useAuthStore((state) => state.user);
  const searchQuery = useFilterStore((state) => state.searchQuery);
  const category = useFilterStore((state) => state.category);
  const setSearchQuery = useFilterStore((state) => state.setSearchQuery);
  const setCategory = useFilterStore((state) => state.setCategory);
  const resetFilters = useFilterStore((state) => state.resetFilters);

  const { data, isPending, isError, error, refetch, isRefetching } = useSessions();
  const { data: bookings = [] } = useBookings(user?.id);
  const activeBookings = bookings.filter((booking) => booking.status === 'confirmed');

  const sessions = React.useMemo(
    () => filterSessions(data ?? [], searchQuery, category),
    [data, searchQuery, category],
  );

  const firstName = (user?.fullName ?? 'Student').split(' ')[0];
  const hasActiveFilters = searchQuery.trim().length > 0 || category !== ALL_CATEGORY;

  const openSession = useCallback(
    (session: TutoringSession) => {
      navigation.navigate('SessionDetails', { sessionId: session.id });
    },
    [navigation],
  );

  const renderItem = useCallback(
    ({ item }: { item: TutoringSession }) => <SessionCard session={item} booked={activeBookings.some((booking) => booking.sessionId === item.id)} conflict={Boolean(findConflictingBooking(item, activeBookings))} onPress={openSession} />,
    [openSession, activeBookings],
  );

  const header = (
    <View>
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Text style={styles.greeting}>{greeting()},</Text>
          <Text style={styles.name}>{firstName}</Text>
          <Text style={styles.heroSub}>Find a peer tutor and book your next study session.</Text>
        </View>
        <Pressable
          onPress={() => navigation.getParent<NavigationProp<MainTabParamList>>()?.navigate('ProfileTab')}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
          hitSlop={8}
        >
          <Avatar name={user?.fullName ?? 'Student'} size={46} color={colors.accent} />
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <SearchBar value={searchQuery} onChangeText={setSearchQuery} />
      </View>
      <View style={styles.filterWrap}>
        <CategoryFilter selected={category} onSelect={setCategory} />
      </View>

      <View style={styles.resultRow}>
        <Text style={styles.sectionTitle}>Tutoring sessions</Text>
        {!isPending && !isError ? (
          <Text style={styles.resultCount}>
            {sessions.length} {sessions.length === 1 ? 'result' : 'results'}
          </Text>
        ) : null}
      </View>
    </View>
  );

  const empty = () => {
    if (isPending) return <LoadingState message="Loading sessions…" />;
    if (isError) {
      return (
        <ErrorState
          title="Could not load sessions"
          message={error instanceof Error ? error.message : 'Please check your connection and try again.'}
          onRetry={() => void refetch()}
        />
      );
    }
    return (
      <EmptyState
        icon="search-outline"
        title="No sessions found"
        message={
          hasActiveFilters
            ? 'Try another subject, tutor name, or category.'
            : 'No tutoring sessions are posted yet. Check back soon.'
        }
        actionLabel={hasActiveFilters ? 'Clear filters' : undefined}
        onAction={hasActiveFilters ? resetFilters : undefined}
      />
    );
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={sessions}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={[styles.listContent, sessions.length === 0 && styles.listContentEmpty]}
        ItemSeparatorComponent={Separator}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={4}
        maxToRenderPerBatch={5}
        windowSize={7}
        removeClippedSubviews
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
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl + spacing.lg,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroText: {
    flex: 1,
    marginRight: spacing.md,
  },
  greeting: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.75)',
    fontWeight: '500',
  },
  name: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.white,
    marginTop: 2,
  },
  heroSub: {
    fontSize: 13.5,
    color: 'rgba(255,255,255,0.82)',
    marginTop: spacing.xs,
    lineHeight: 19,
  },
  searchWrap: {
    paddingHorizontal: spacing.xl,
    marginTop: -spacing.xxl,
  },
  filterWrap: {
    marginTop: spacing.md,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.subheading,
    fontSize: 17,
  },
  resultCount: {
    ...typography.caption,
  },
  separator: {
    height: spacing.md + 2,
  },
});
