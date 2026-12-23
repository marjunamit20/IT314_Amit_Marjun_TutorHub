import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../src/services/authService';
import { profileService } from '../src/services/profileService';

const registration = {
  fullName: '  Maria Santos  ',
  studentId: '2026-00111',
  program: 'BS Computer Science',
  email: 'Maria@Campus.edu',
  password: 'tutorhub123',
};

describe('authService (local mode)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('starts with no accounts, so unregistered users cannot log in', async () => {
    const result = await authService.login('nobody@campus.edu', 'tutorhub123');
    expect(result.user).toBeNull();
    expect(result.error).toBe('Incorrect email or password.');
  });

  it('registers a user, persists the session, logs out, and logs back in', async () => {
    const registered = await authService.register(registration);
    expect(registered.error).toBeNull();
    expect(registered.user?.email).toBe('maria@campus.edu');
    expect(registered.user?.fullName).toBe('Maria Santos');

    // Session is restored from AsyncStorage.
    expect((await authService.getCurrentUser())?.email).toBe('maria@campus.edu');

    await authService.logout();
    expect(await authService.getCurrentUser()).toBeNull();

    const wrong = await authService.login('maria@campus.edu', 'wrong-password');
    expect(wrong.user).toBeNull();
    expect(wrong.error).toBe('Incorrect email or password.');

    const login = await authService.login('MARIA@CAMPUS.EDU', 'tutorhub123');
    expect(login.error).toBeNull();
    expect(login.user?.studentId).toBe('2026-00111');
  });

  it('rejects a duplicate email registration', async () => {
    await authService.register(registration);
    const duplicate = await authService.register({ ...registration, fullName: 'Other Name' });
    expect(duplicate.user).toBeNull();
    expect(duplicate.error).toBe('An account with this email already exists.');
  });
});

describe('profileService (local mode)', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('creates a default profile from the account and saves updates', async () => {
    const registered = await authService.register(registration);
    const user = registered.user!;

    const initial = await profileService.fetchProfile(user);
    expect(initial.fullName).toBe('Maria Santos');
    expect(initial.email).toBe('maria@campus.edu');
    expect(initial.studentId).toBe('2026-00111');
    expect(initial.yearLevel).toBe('1st Year');
    expect(initial.avatarUrl).toBeNull();

    const saved = await profileService.saveProfile(user, {
      fullName: 'Maria R. Santos',
      studentId: '2026-00111',
      program: 'BS Computer Science',
      yearLevel: '2nd Year',
      bio: '  Loves math  ',
      avatarUrl: 'file:///photo.jpg',
    });
    expect(saved.fullName).toBe('Maria R. Santos');
    expect(saved.yearLevel).toBe('2nd Year');
    expect(saved.bio).toBe('Loves math');
    expect(saved.avatarUrl).toBe('file:///photo.jpg');

    const reloaded = await profileService.fetchProfile(user);
    expect(reloaded.program).toBe('BS Computer Science');
    expect(reloaded.bio).toBe('Loves math');
    expect(reloaded.avatarUrl).toBe('file:///photo.jpg');
  });

  it('returns the local photo URI unchanged when there is no Supabase client', async () => {
    const registered = await authService.register(registration);
    const uri = await profileService.uploadAvatar(registered.user!, 'file:///picked/photo.jpg');
    expect(uri).toBe('file:///picked/photo.jpg');
  });
});
