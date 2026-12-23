import React from 'react';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';
import { CATEGORIES, ALL_CATEGORY } from '../data/sessions';
import { colors, radius, spacing } from '../theme';

interface Props {
  selected: string;
  onSelect: (category: string) => void;
}

const OPTIONS: string[] = [ALL_CATEGORY, ...CATEGORIES];

export function CategoryFilter({ selected, onSelect }: Props) {
  return (
    <FlatList
      horizontal
      data={OPTIONS}
      keyExtractor={(item) => item}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => {
        const active = item === selected;
        return (
          <Pressable
            onPress={() => onSelect(item)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            style={[styles.chip, active && styles.chipActive]}
          >
            <Text style={[styles.label, active && styles.labelActive]}>{item}</Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: spacing.xl,
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textMuted,
  },
  labelActive: {
    color: colors.white,
  },
});
