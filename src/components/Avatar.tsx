import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

interface Props {
  name: string;
  size?: number;
  color?: string;
  uri?: string | null;
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/^(Prof\.|Dr\.|Mr\.|Ms\.|Engr\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Circular avatar: shows a photo when a URI exists, otherwise colored initials. */
export function Avatar({ name, size = 48, color = colors.primary, uri }: Props) {
  const dimension = { width: size, height: size, borderRadius: size / 2 };
  if (uri) {
    return <Image source={{ uri }} style={[styles.image, dimension]} accessibilityLabel={`${name} photo`} />;
  }
  return (
    <View style={[styles.fallback, dimension, { backgroundColor: color }]} accessibilityLabel={`${name} avatar`}>
      <Text style={[styles.initials, { fontSize: size * 0.36 }]}>{getInitials(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: colors.primaryLight,
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: colors.white,
    fontWeight: '800',
  },
});
