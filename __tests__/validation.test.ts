import {
  hasErrors,
  isValidEmail,
  validateBookingForm,
  validateLoginForm,
  validatePassword,
  validateProfileForm,
  validateRegisterForm,
} from '../src/utils/validation';

describe('email and password rules', () => {
  it('accepts valid emails and rejects invalid ones', () => {
    expect(isValidEmail('student@university.edu')).toBe(true);
    expect(isValidEmail('  spaced@mail.com ')).toBe(true);
    expect(isValidEmail('no-at-sign.com')).toBe(false);
    expect(isValidEmail('missing@domain')).toBe(false);
    expect(isValidEmail('')).toBe(false);
  });

  it('requires 8+ characters with a letter and a number', () => {
    expect(validatePassword('tutorhub123')).toBeUndefined();
    expect(validatePassword('')).toBe('Password is required.');
    expect(validatePassword('short1')).toBe('Password must be at least 8 characters.');
    expect(validatePassword('allletters')).toBe('Password must contain at least one letter and one number.');
    expect(validatePassword('12345678')).toBe('Password must contain at least one letter and one number.');
  });
});

describe('validateLoginForm', () => {
  it('passes with valid input', () => {
    expect(hasErrors(validateLoginForm({ email: 'a@b.co', password: 'secret' }))).toBe(false);
  });

  it('reports both missing fields', () => {
    const errors = validateLoginForm({ email: '', password: '' });
    expect(errors.email).toBe('Email is required.');
    expect(errors.password).toBe('Password is required.');
  });
});

describe('validateRegisterForm', () => {
  const valid = {
    fullName: 'Juan Dela Cruz',
    studentId: '2026-00123',
    program: 'BS Information Technology',
    email: 'juan@university.edu',
    password: 'tutorhub123',
    confirmPassword: 'tutorhub123',
  };

  it('passes with valid input', () => {
    expect(hasErrors(validateRegisterForm(valid))).toBe(false);
  });

  it('rejects mismatched passwords', () => {
    const errors = validateRegisterForm({ ...valid, confirmPassword: 'different1' });
    expect(errors.confirmPassword).toBe('Passwords do not match.');
  });

  it('rejects short names and bad student IDs', () => {
    const errors = validateRegisterForm({ ...valid, fullName: 'Jo', studentId: '!!' });
    expect(errors.fullName).toBe('Enter your complete name.');
    expect(errors.studentId).toMatch(/4–20/);
  });

  it('rejects an invalid email and weak password', () => {
    const errors = validateRegisterForm({ ...valid, email: 'bad', password: 'short', confirmPassword: 'short' });
    expect(errors.email).toBe('Enter a valid email address.');
    expect(errors.password).toBe('Password must be at least 8 characters.');
  });
});

describe('validateBookingForm', () => {
  it('passes with student ID, topic, and no notes', () => {
    expect(hasErrors(validateBookingForm({ studentId: '2026-00123', topic: 'Derivatives' }))).toBe(false);
  });

  it('requires student ID and topic', () => {
    const errors = validateBookingForm({ studentId: '  ', topic: '' });
    expect(errors.studentId).toBe('Student ID is required.');
    expect(errors.topic).toBe('Topic is required.');
  });

  it('rejects a too-short topic and a too-long topic', () => {
    expect(validateBookingForm({ studentId: '2026-00123', topic: 'ab' }).topic).toMatch(/at least 3/);
    expect(validateBookingForm({ studentId: '2026-00123', topic: 'x'.repeat(121) }).topic).toMatch(/under 120/);
  });

  it('rejects notes longer than 500 characters', () => {
    const errors = validateBookingForm({
      studentId: '2026-00123',
      topic: 'Derivatives',
      notes: 'n'.repeat(501),
    });
    expect(errors.notes).toMatch(/under 500/);
  });
});

describe('validateProfileForm', () => {
  it('passes with valid profile fields', () => {
    expect(
      hasErrors(
        validateProfileForm({
          fullName: 'Test Student',
          studentId: '2026-00001',
          program: 'BSIT',
          yearLevel: '3rd Year',
          bio: 'Loves math',
        }),
      ),
    ).toBe(false);
  });

  it('reports missing required fields', () => {
    const errors = validateProfileForm({ fullName: '', studentId: '', program: '', yearLevel: '' });
    expect(errors.fullName).toBe('Full name is required.');
    expect(errors.studentId).toBe('Student ID is required.');
    expect(errors.program).toBe('Program is required.');
    expect(errors.yearLevel).toBe('Year level is required.');
  });
});
