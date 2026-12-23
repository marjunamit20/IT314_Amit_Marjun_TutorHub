import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CATEGORY_COLORS, colors, radius, spacing } from '../theme';

interface Props {
  label: string;
  variant?: 'category' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';
}

const VARIANTS: Record<string, { bg: string; fg: string }> = {
  success: { bg: colors.successLight, fg: colors.success },
  danger: { bg: colors.dangerLight, fg: colors.danger },
  warning: { bg: colors.warningLight, fg: colors.warning },
  info: { bg: colors.infoLight, fg: colors.info },
  neutral: { bg: '#EEF2F7', fg: colors.textMuted },
};

export function Badge({ label, variant = 'category' }: Props) {
  const palette = variant === 'category' ? CATEGORY_COLORS[label] ?? CATEGORY_COLORS.Other : VARIANTS[variant];
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.text, { color: palette.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
