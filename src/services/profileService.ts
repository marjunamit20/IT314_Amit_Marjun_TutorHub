import type { AuthUser, UserProfile } from '../types';
import { getJSON, setJSON, STORAGE_KEYS } from './storage';
import { supabase } from './supabase';
import * as FileSystem from 'expo-file-system/legacy';
import * as ImageManipulator from 'expo-image-manipulator';
import { decode } from 'base64-arraybuffer';

export type ProfilePatch = Pick<UserProfile, 'fullName' | 'studentId' | 'program' | 'yearLevel' | 'bio' | 'avatarUrl'>;

interface ProfileRow {
  id: string;
  full_name: string | null;
  email: string | null;
  student_id: string | null;
  program: string | null;
  year_level: string | null;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

function mapProfileRow(row: ProfileRow, emailFallback = ''): UserProfile {
  return {
    id: row.id,
    fullName: row.full_name ?? '',
    email: row.email ?? emailFallback,
    studentId: row.student_id ?? '',
    program: row.program ?? '',
    yearLevel: row.year_level ?? '',
    avatarUrl: row.avatar_url,
    bio: row.bio,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function readLocalProfiles(): Promise<Record<string, UserProfile>> {
  return getJSON<Record<string, UserProfile>>(STORAGE_KEYS.localProfiles, {});
}

function defaultProfile(user: AuthUser): UserProfile {
  const now = new Date().toISOString();
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    studentId: user.studentId,
    program: '',
    yearLevel: '1st Year',
    avatarUrl: null,
    bio: null,
    createdAt: now,
    updatedAt: now,
  };
}

export const profileService = {
  async fetchProfile(user: AuthUser): Promise<UserProfile> {
    if (supabase) {
      const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) {
        // The database trigger usually creates the row. If it is missing, insert it.
        const { data: created, error: insertError } = await supabase
          .from('profiles')
          .insert({
            id: user.id,
            full_name: user.fullName,
            email: user.email,
            student_id: user.studentId,
            year_level: '1st Year',
          })
          .select('*')
          .single();
        if (insertError) throw new Error(insertError.message);
        return mapProfileRow(created as ProfileRow, user.email);
      }
      return mapProfileRow(data as ProfileRow, user.email);
    }

    const profiles = await readLocalProfiles();
    return profiles[user.id] ?? defaultProfile(user);
  },

  async saveProfile(user: AuthUser, patch: ProfilePatch): Promise<UserProfile> {
    if (supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: patch.fullName.trim(),
          student_id: patch.studentId.trim(),
          program: patch.program.trim(),
          year_level: patch.yearLevel.trim(),
          bio: patch.bio?.trim() || null,
          avatar_url: patch.avatarUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', user.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return mapProfileRow(data as ProfileRow, user.email);
    }

    const profiles = await readLocalProfiles();
    const current = profiles[user.id] ?? defaultProfile(user);
    const next: UserProfile = {
      ...current,
      ...patch,
      fullName: patch.fullName.trim(),
      studentId: patch.studentId.trim(),
      program: patch.program.trim(),
      yearLevel: patch.yearLevel.trim(),
      bio: patch.bio?.trim() || null,
      updatedAt: new Date().toISOString(),
    };
    await setJSON(STORAGE_KEYS.localProfiles, { ...profiles, [user.id]: next });
    return next;
  },

  /**
   * Upload a picked/captured photo. In Supabase mode the image goes to the
   * public "avatars" storage bucket under the user's own folder.
   * In local mode the local file URI is returned as-is.
   */
   
async uploadAvatar(user: AuthUser, localUri: string): Promise<string> {
  if (!supabase) return localUri;

  try {
    // Convert selected photo to JPEG
    const manipulated = await ImageManipulator.manipulateAsync(
      localUri,
      [],
      {
        compress: 0.8,
        format: ImageManipulator.SaveFormat.JPEG,
      }
    );

    // Read image as Base64
    const base64 = await FileSystem.readAsStringAsync(
      manipulated.uri,
      {
        encoding: FileSystem.EncodingType.Base64,
      }
    );

    // Convert Base64 to binary ArrayBuffer
    const arrayBuffer = decode(base64);

    if (arrayBuffer.byteLength === 0) {
      throw new Error('Image file is empty.');
    }

    const path = `${user.id}/avatar-${Date.now()}.jpg`;

    // Upload to Supabase Storage
    const { error } = await supabase.storage
      .from('avatars')
      .upload(path, arrayBuffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (error) throw error;

    const { data } = supabase.storage
      .from('avatars')
      .getPublicUrl(path);

    return data.publicUrl;

  } catch (error) {
    console.error('Avatar upload error:', error);

    throw new Error(
      `Photo upload failed: ${
        error instanceof Error ? error.message : 'Unknown error'
      }`
    );
  }
},
};