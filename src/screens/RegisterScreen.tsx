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
import { hasErrors, validateRegisterForm, type FieldErrors, type RegisterForm } from '../utils/validation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

const EMPTY_FORM: RegisterForm = {
  fullName: '',
  studentId: '',
  program: '',
  email: '',
  password: '',
  confirmPassword: '',
};

export function RegisterScreen({ navigation }: Props) {
  const register = useAuthStore((state) => state.register);
  const error = useAuthStore((state) => state.error);
  const [form, setForm] = useState<RegisterForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors<keyof RegisterForm>>({});
  const [submitting, setSubmitting] = useState(false);

  const updateField = (field: keyof RegisterForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handleRegister = async () => {
    const nextErrors = validateRegisterForm(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    setSubmitting(true);
    try {
      const result = await register({
        fullName: form.fullName,
        studentId: form.studentId,
        program: form.program,
        email: form.email,
        password: form.password,
      });
      if (result.ok && result.message) {
        // Supabase requires email confirmation before the first login.
        navigation.navigate('Login');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Create your student account</Text>
          <Text style={styles.subtitle}>Join TutorHub to book peer tutoring sessions on campus.</Text>

          <Card style={styles.card}>
            {error ? (
              <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AppInput
              label="Full name"
              icon="person-outline"
              placeholder="Juan Dela Cruz"
              value={form.fullName}
              onChangeText={(text) => updateField('fullName', text)}
              error={errors.fullName}
              autoCapitalize="words"
              autoComplete="name"
              required
            />
            <AppInput
              label="Student ID"
              icon="card-outline"
              placeholder="2026-00123"
              value={form.studentId}
              onChangeText={(text) => updateField('studentId', text)}
              error={errors.studentId}
              autoCapitalize="characters"
              autoCorrect={false}
              required
            />
            <AppInput
              label="Program"
              icon="book-outline"
              placeholder="BS Information Technology"
              value={form.program}
              onChangeText={(text) => updateField('program', text)}
              error={errors.program}
              autoCapitalize="words"
              required
            />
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
              required
            />
            <AppInput
              label="Password"
              icon="lock-closed-outline"
              placeholder="At least 8 characters with a number"
              value={form.password}
              onChangeText={(text) => updateField('password', text)}
              error={errors.password}
              hint="Use 8+ characters with at least one letter and one number."
              secureTextEntry
              autoCapitalize="none"
              required
            />
            <AppInput
              label="Confirm password"
              icon="shield-checkmark-outline"
              placeholder="Type your password again"
              value={form.confirmPassword}
              onChangeText={(text) => updateField('confirmPassword', text)}
              error={errors.confirmPassword}
              secureTextEntry
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              required
            />

            <AppButton
              title="Create account"
              icon="person-add-outline"
              onPress={handleRegister}
              loading={submitting}
            />
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account?</Text>
            <Pressable onPress={() => navigation.navigate('Login')} hitSlop={8} accessibilityRole="button">
              <Text style={styles.link}>Log in</Text>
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
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.primaryDark,
    marginTop: spacing.sm,
  },
  subtitle: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
    lineHeight: 20,
  },
  card: {
    padding: spacing.xl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.dangerLight,
    marginBottom: spacing.lg,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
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
