import React, { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useQueryClient } from '@tanstack/react-query';
import { AppButton } from '../components/AppButton';
import { AppInput } from '../components/AppInput';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { ErrorState, LoadingState } from '../components/StateViews';
import { useProfile, useProfileActions } from '../hooks/useProfile';
import { useAuthContext } from '../contexts/AuthContext';
import { useAuthStore } from '../stores/authStore';
import { colors, radius, spacing } from '../theme';
import {
  hasErrors,
  validateProfileForm,
  type FieldErrors,
  type ProfileForm,
} from '../utils/validation';

const EMPTY_FORM: ProfileForm = {
  fullName: '',
  studentId: '',
  program: '',
  yearLevel: '1st Year',
  bio: '',
};

export function ProfileScreen() {
  const { isLocalMode } = useAuthContext();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();
  const { data: profile, isPending, isError, error, refetch } = useProfile(user);
  const { saveProfile, uploadAvatar } = useProfileActions(user);

  const [form, setForm] = useState<ProfileForm>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldErrors<keyof ProfileForm>>({});
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setForm({
      fullName: profile.fullName,
      studentId: profile.studentId,
      program: profile.program,
      yearLevel: profile.yearLevel,
      bio: profile.bio ?? '',
    });
    setAvatarPreview(null);
  }, [profile]);

  const updateField = (field: keyof ProfileForm, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const handlePickedImage = async (uri: string) => {
    setAvatarPreview(uri);
    try {
      const updated = await uploadAvatar.mutateAsync(uri);
      setAvatarPreview(updated.avatarUrl);
      Alert.alert('Photo updated', 'Your new profile photo has been saved.');
    } catch (err) {
      setAvatarPreview(null);
      Alert.alert('Photo upload failed', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const pickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Gallery permission needed',
          'Allow photo access in your device settings to choose a profile photo.',
        );
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        await handlePickedImage(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Could not open gallery', 'Please try again.');
    }
  };

  const takePhoto = async () => {
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Camera permission needed',
          'Allow camera access in your device settings to take a profile photo.',
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.6,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        await handlePickedImage(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Could not open camera', 'Please try again.');
    }
  };

  const handleSave = async () => {
    const nextErrors = validateProfileForm(form);
    setErrors(nextErrors);
    if (hasErrors(nextErrors)) return;
    if (!profile) return;
    try {
      await saveProfile.mutateAsync({
        fullName: form.fullName,
        studentId: form.studentId,
        program: form.program,
        yearLevel: form.yearLevel,
        bio: form.bio ?? '',
        avatarUrl: avatarPreview || profile.avatarUrl || null,
      });
      Alert.alert('Profile saved', 'Your student information has been updated.');
    } catch (err) {
      Alert.alert('Could not save profile', err instanceof Error ? err.message : 'Please try again.');
    }
  };

  const handleLogout = () => {
    Alert.alert('Log out?', 'You will need to log in again to book sessions.', [
      { text: 'Stay logged in', style: 'cancel' },
      {
        text: 'Log out',
        style: 'destructive',
        onPress: () => {
          void (async () => {
            await logout();
            queryClient.clear();
          })();
        },
      },
    ]);
  };

  if (isPending) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <LoadingState message="Loading your profile…" />
      </SafeAreaView>
    );
  }

  if (isError || !profile) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ErrorState
          title="Could not load your profile"
          message={error instanceof Error ? error.message : 'Please try again.'}
          onRetry={() => void refetch()}
        />
      </SafeAreaView>
    );
  }

  const displayAvatar = avatarPreview ?? profile.avatarUrl;
  const uploading = uploadAvatar.isPending;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.heading}>Profile</Text>
            <Text style={styles.subheading}>Manage your student information and photo.</Text>
          </View>

          <Card style={styles.photoCard}>
            <View style={styles.avatarWrap}>
              <Avatar name={profile.fullName || 'Student'} size={96} color={colors.primary} uri={displayAvatar} />
              {uploading ? (
                <View style={styles.uploadingOverlay}>
                  <Text style={styles.uploadingText}>Uploading…</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.profileName}>{profile.fullName || 'Student'}</Text>
            <Text style={styles.profileEmail}>{profile.email}</Text>
            <View style={styles.photoActions}>
              <AppButton
                title="Gallery"
                icon="images-outline"
                variant="ghost"
                onPress={() => void pickFromGallery()}
                disabled={uploading}
                style={styles.photoButton}
              />
              <AppButton
                title="Camera"
                icon="camera-outline"
                variant="ghost"
                onPress={() => void takePhoto()}
                disabled={uploading}
                style={styles.photoButton}
              />
            </View>
          </Card>

          <Card>
            <Text style={styles.formTitle}>Student information</Text>
            <AppInput
              label="Full name"
              icon="person-outline"
              value={form.fullName}
              onChangeText={(text) => updateField('fullName', text)}
              error={errors.fullName}
              autoCapitalize="words"
              required
            />
            <AppInput
              label="Student ID"
              icon="card-outline"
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
              label="Year level"
              icon="school-outline"
              placeholder="3rd Year"
              value={form.yearLevel}
              onChangeText={(text) => updateField('yearLevel', text)}
              error={errors.yearLevel}
              required
            />
            <AppInput
              label="Bio (optional)"
              placeholder="A short note about your study goals"
              value={form.bio}
              onChangeText={(text) => updateField('bio', text)}
              error={errors.bio}
              multiline
              maxLength={300}
            />
            <AppInput
              label="Email"
              icon="mail-outline"
              value={profile.email}
              editable={false}
              hint="Email cannot be changed here."
            />

            <AppButton
              title="Save profile"
              icon="save-outline"
              onPress={() => void handleSave()}
              loading={saveProfile.isPending}
            />
          </Card>

          <Card style={styles.accountCard}>
            <Text style={styles.formTitle}>Account</Text>
            <View style={styles.modeRow}>
              <Ionicons
                name={isLocalMode ? 'phone-portrait-outline' : 'cloud-done-outline'}
                size={18}
                color={isLocalMode ? colors.warning : colors.success}
              />
              <Text style={styles.modeText}>
                {isLocalMode
                  ? 'Local mode: data is stored on this device only.'
                  : 'Connected to Supabase: your data is synced to the cloud.'}
              </Text>
            </View>
            <AppButton
              title="Log out"
              icon="log-out-outline"
              variant="danger"
              onPress={handleLogout}
            />
          </Card>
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
    padding: spacing.lg,
    gap: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  header: {
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.sm,
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.primaryDark,
  },
  subheading: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  photoCard: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 48,
    backgroundColor: colors.overlay,
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadingText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  profileName: {
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  profileEmail: {
    fontSize: 13.5,
    color: colors.textMuted,
    marginTop: 2,
    marginBottom: spacing.md,
  },
  photoActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignSelf: 'stretch',
  },
  photoButton: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: spacing.sm,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: spacing.lg,
  },
  accountCard: {
    marginBottom: spacing.lg,
  },
  modeRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.background,
    padding: spacing.md,
    borderRadius: radius.md,
    marginBottom: spacing.lg,
  },
  modeText: {
    flex: 1,
    fontSize: 12.5,
    color: colors.textMuted,
    lineHeight: 18,
  },
});
