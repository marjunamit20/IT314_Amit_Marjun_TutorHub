import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ALL_CATEGORY } from '../data/sessions';
import { sessionService } from '../services/sessionService';
import { useFilterStore } from '../stores/filterStore';
import type { TutoringSession } from '../types';

export const sessionKeys = {
  all: ['sessions'] as const,
};

/** Pure filter used by the Sessions screen and by unit tests. */
export function filterSessions(
  sessions: TutoringSession[],
  searchQuery: string,
  category: string,
): TutoringSession[] {
  const query = searchQuery.trim().toLowerCase();
  return sessions.filter((session) => {
    const matchesCategory = category === ALL_CATEGORY || session.category === category;
    if (!matchesCategory) return false;
    if (!query) return true;
    return [session.title, session.subject, session.category, session.tutor.name, session.room]
      .join(' ')
      .toLowerCase()
      .includes(query);
  });
}

export function useSessions() {
  return useQuery({
    queryKey: sessionKeys.all,
    queryFn: sessionService.fetchSessions,
  });
}

/** Sessions filtered by the Zustand filter store (search + category). */
export function useFilteredSessions() {
  const query = useSessions();
  const searchQuery = useFilterStore((state) => state.searchQuery);
  const category = useFilterStore((state) => state.category);

  const sessions = useMemo(
    () => filterSessions(query.data ?? [], searchQuery, category),
    [query.data, searchQuery, category],
  );

  return { ...query, sessions };
}
