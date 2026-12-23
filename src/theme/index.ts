/**
 * TutorHub design system.
 * One source of truth for colors, spacing, radius, typography and shadows.
 */
export const colors = {
  primary: '#1D3F72',
  primaryDark: '#12294D',
  primaryLight: '#E8EEF8',
  accent: '#D9A21B',
  accentLight: '#FBF3DF',
  background: '#F3F6FB',
  surface: '#FFFFFF',
  text: '#16233A',
  textMuted: '#62718A',
  border: '#DDE5F0',
  success: '#1B8A6B',
  successLight: '#E3F5EF',
  danger: '#C9394A',
  dangerLight: '#FBEAEC',
  warning: '#B7791F',
  warningLight: '#FDF3E1',
  info: '#2F6FED',
  infoLight: '#E8F0FE',
  white: '#FFFFFF',
  overlay: 'rgba(18, 41, 77, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  pill: 999,
} as const;

export const typography = {
  title: { fontSize: 26, fontWeight: '800' as const, color: colors.text },
  heading: { fontSize: 20, fontWeight: '700' as const, color: colors.text },
  subheading: { fontSize: 16, fontWeight: '700' as const, color: colors.text },
  body: { fontSize: 15, fontWeight: '400' as const, color: colors.text },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const, color: colors.text },
  caption: { fontSize: 13, fontWeight: '500' as const, color: colors.textMuted },
  small: { fontSize: 12, fontWeight: '500' as const, color: colors.textMuted },
} as const;

export const shadows = {
  card: {
    shadowColor: '#12294D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  floating: {
    shadowColor: '#12294D',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 18,
    elevation: 6,
  },
} as const;

export const CATEGORY_COLORS: Record<string, { bg: string; fg: string }> = {
  Mathematics: { bg: '#E8EEF8', fg: '#1D3F72' },
  Science: { bg: '#E3F5EF', fg: '#1B8A6B' },
  Programming: { bg: '#EDE9FE', fg: '#5B3FC4' },
  Languages: { bg: '#FDF3E1', fg: '#B7791F' },
  Business: { bg: '#FBEAEC', fg: '#C9394A' },
  Engineering: { bg: '#E8F0FE', fg: '#2F6FED' },
  Other: { bg: '#EEF2F7', fg: '#62718A' },
};

export const AVATAR_COLORS = ['#1D3F72', '#1B8A6B', '#5B3FC4', '#B7791F', '#C9394A', '#2F6FED'];
