import { filterSessions } from '../src/hooks/useSessions';
import { SAMPLE_SESSIONS } from '../src/data/sessions';

describe('filterSessions', () => {
  it('returns all sessions with no search and the All category', () => {
    expect(filterSessions(SAMPLE_SESSIONS, '', 'All')).toHaveLength(8);
  });

  it('searches by subject', () => {
    const result = filterSessions(SAMPLE_SESSIONS, 'calculus', 'All');
    expect(result.map((s) => s.id)).toEqual([SAMPLE_SESSIONS[0].id]);
  });

  it('searches by tutor name (case insensitive)', () => {
    const result = filterSessions(SAMPLE_SESSIONS, 'VILLANUEVA', 'All');
    expect(result).toHaveLength(2);
    expect(result.every((s) => s.tutor.name === 'Dr. Marco Villanueva')).toBe(true);
  });

  it('filters by category', () => {
    const result = filterSessions(SAMPLE_SESSIONS, '', 'Programming');
    expect(result).toHaveLength(2);
    expect(result.every((s) => s.category === 'Programming')).toBe(true);
  });

  it('combines search and category', () => {
    expect(filterSessions(SAMPLE_SESSIONS, 'python', 'Programming')).toHaveLength(1);
    expect(filterSessions(SAMPLE_SESSIONS, 'python', 'Science')).toHaveLength(0);
  });

  it('ignores surrounding spaces in the search query', () => {
    expect(filterSessions(SAMPLE_SESSIONS, '  accounting  ', 'All')).toHaveLength(1);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterSessions(SAMPLE_SESSIONS, 'astrophysics', 'All')).toEqual([]);
  });
});
