import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { profileService, type ProfilePatch } from '../services/profileService';
import { useAuthStore } from '../stores/authStore';
import type { AuthUser, UserProfile } from '../types';

export const profileKeys = {
  forUser: (userId: string | undefined) => ['profile', userId] as const,
};

export function useProfile(user: AuthUser | null | undefined) {
  return useQuery({
    queryKey: profileKeys.forUser(user?.id),
    queryFn: () => profileService.fetchProfile(user as AuthUser),
    enabled: Boolean(user?.id),
  });
}

export function useProfileActions(user: AuthUser | null | undefined) {
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((state) => state.updateUser);
  const key = profileKeys.forUser(user?.id);

  const saveProfile = useMutation({
    mutationFn: async (patch: ProfilePatch): Promise<UserProfile> => {
      if (!user) throw new Error('You must be logged in to update your profile.');
      return profileService.saveProfile(user, patch);
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(key, profile);
      updateUser({ fullName: profile.fullName, studentId: profile.studentId });
    },
  });

  const uploadAvatar = useMutation({
    mutationFn: async (localUri: string): Promise<UserProfile> => {
      if (!user) throw new Error('You must be logged in to change your photo.');
      const avatarUrl = await profileService.uploadAvatar(user, localUri);
      const current = queryClient.getQueryData<UserProfile>(key) ?? (await profileService.fetchProfile(user));
      return profileService.saveProfile(user, {
        fullName: current.fullName,
        studentId: current.studentId,
        program: current.program,
        yearLevel: current.yearLevel,
        bio: current.bio,
        avatarUrl,
      });
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(key, profile);
    },
  });

  return { saveProfile, uploadAvatar };
}
