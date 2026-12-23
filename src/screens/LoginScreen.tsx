import React, { useState } from 'react';
import {

  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { Card } from '../components/Card';
import { useAuthStore } from '../stores/authStore';
import type { AuthStackParamList } from '../navigation/types';
import { colors, radius, spacing } from '../theme';
import { hasErrors, validateLoginForm, type FieldErrors, type LoginForm } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Login'>;

export function LoginScreen({ navigation }: Props) {
  const login = useAuthStore((state) => state.login);
  const error = useAuthStore((state) => state.error);
  const infoMessage = useAuthStore((state) => state.infoMessage);
  const clearInfoMessage = useAuthStore((state) => state.clearInfoMessage);
  const [form, setForm] = useState<LoginForm>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<keyof LoginForm>>({});
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field: keyof LoginForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleLogin = async () => {
    const nextErrors = validateLoginForm(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    setSubmitting(true);
    try {
      await login(form.email, form.password);
      // On success the root navigator switches to the main tabs automatically.
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.brand}>
            <View style={styles.logoBox}>
              <Ionicons name="school" size={34} color={colors.white} />
            </View>
            <Text style={styles.appName}>TutorHub</Text>
            <Text style={styles.tagline}>Learn together. Book a peer tutor on campus.</Text>
          </View>

          <Card style={styles.card}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subheading}>Log in with your student account.</Text>

            {infoMessage ? (
              <View style={[styles.banner, styles.infoBanner]}>
                <Ionicons name="mail-outline" size={18} color={colors.info} />
                <Text style={[styles.bannerText, { color: colors.info }]}>{infoMessage}</Text>
              </View>
            ) : null}

            {error ? (
              <View style={[styles.banner, styles.errorBanner]} accessibilityLiveRegion="polite">
                <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={[styles.bannerText, { color: colors.danger }]}>{error}</Text>
              </View>
            ) : null}

            <AppInput
              label="Email"
              icon="mail-outline"
              placeholder="student@university.edu"
              value={form.email}
              onChangeText={(text) => updateField('email', text)}
              error={errors.email}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              required
            />
            <AppInput
              label="Password"
              icon="lock-closed-outline"
              placeholder="Enter your password"
              value={form.password}
              onChangeText={(text) => updateField('password', text)}
              error={errors.password}
              secureTextEntry
              autoCapitalize="none"
              autoComplete="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              required
            />

            <AppButton title="Log in" icon="log-in-outline" onPress={handleLogin} loading={submitting} />
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to TutorHub?</Text>
            <Pressable
              onPress={() => {
                clearInfoMessage();
                navigation.navigate('Register');
              }}
              hitSlop={8}
              accessibilityRole="button"
            >
              <Text style={styles.link}>Create an account</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  content: {
    padding: spacing.xl,
    paddingBottom: spacing.xxxl,
  },
  brand: {
    alignItems: 'center',
    marginTop: spacing.lg,
    marginBottom: spacing.xxl,
  },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  appName: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  tagline: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  card: {
    padding: spacing.xl,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
  },
  subheading: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  infoBanner: {
    backgroundColor: colors.infoLight,
  },
  errorBanner: {
    backgroundColor: colors.dangerLight,
  },
  bannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xxl,
    gap: spacing.xs,
  },
  footerText: {
    fontSize: 14,
    color: colors.textMuted,
  },
  link: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.primary,
  },
});
