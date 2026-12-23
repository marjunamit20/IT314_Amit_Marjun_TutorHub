import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '../theme';

/** Shown while the app restores the saved login session. */
export function SplashScreen() {
  return (
    <View style={styles.container}>
      <View style={styles.logoBox}>
        <Ionicons name="school" size={54} color={colors.white} />
      </View>
      <Text style={styles.title}>TutorHub</Text>
      <Text style={styles.tagline}>Campus Peer Tutoring</Text>
      <ActivityIndicator color={colors.accent} size="small" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
  },
  logoBox: {
    width: 104,
    height: 104,
    borderRadius: radius.xl + 6,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: 0.5,
  },
  tagline: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.8)',
    marginTop: spacing.xs,
    fontWeight: '500',
  },
  loader: {
    marginTop: spacing.xxxl,
  },
});
