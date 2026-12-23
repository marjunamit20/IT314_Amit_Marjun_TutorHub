export type FieldErrors<K extends string> = Partial<Record<K, string>>;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function isValidEmail(email: string): boolean { return EMAIL_PATTERN.test(email.trim()); }
export function validateEmail(email: string): string | undefined {
  const value = email.trim();
  if (!value) return 'Email is required.';
  if (!isValidEmail(value)) return 'Enter a valid email address.';
  return undefined;
}
export function validatePassword(password: string): string | undefined {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'Password must contain at least one letter and one number.';
  return undefined;
}
export interface LoginForm { email: string; password: string; }
export function validateLoginForm(form: LoginForm): FieldErrors<keyof LoginForm> {
  const errors: FieldErrors<keyof LoginForm> = {};
  const emailError = validateEmail(form.email); if (emailError) errors.email = emailError;
  if (!form.password) errors.password = 'Password is required.';
  return errors;
}
export interface RegisterForm { fullName: string; studentId: string; program: string; email: string; password: string; confirmPassword: string; }
const STUDENT_ID_PATTERN = /^\d{10}$/;
export function validateRegisterForm(form: RegisterForm): FieldErrors<keyof RegisterForm> {
  const errors: FieldErrors<keyof RegisterForm> = {};
  const fullName = form.fullName.trim();
  if (!fullName) errors.fullName = 'Full name is required.';
  else if (fullName.length < 3 || !/[A-Za-z]/.test(fullName) || /^\d+$/.test(fullName)) errors.fullName = 'Enter a valid full name.';
  if (!form.studentId.trim()) errors.studentId = 'Student ID is required.';
  else if (!STUDENT_ID_PATTERN.test(form.studentId.trim())) errors.studentId = 'Student ID must contain exactly 10 digits.';
  if (!form.program.trim()) errors.program = 'Program is required.';
  const emailError = validateEmail(form.email); if (emailError) errors.email = emailError;
  const passwordError = validatePassword(form.password); if (passwordError) errors.password = passwordError;
  if (!form.confirmPassword) errors.confirmPassword = 'Confirm your password.';
  else if (form.password !== form.confirmPassword) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}
export interface BookingForm { studentId: string; topic: string; notes?: string; }
export function validateBookingForm(form: BookingForm): FieldErrors<'studentId' | 'topic' | 'notes'> {
  const errors: FieldErrors<'studentId' | 'topic' | 'notes'> = {};
  const studentId = form.studentId.trim();
  if (!studentId) errors.studentId = 'Student ID is required.';
  else if (!STUDENT_ID_PATTERN.test(studentId)) errors.studentId = 'Student ID must contain exactly 10 digits.';
  const topic = form.topic.trim();
  if (!topic) errors.topic = 'Topic is required.';
  else if (topic.length < 5) errors.topic = 'Topic must be at least 5 characters.';
  else if (topic.length > 120) errors.topic = 'Keep the topic under 120 characters.';
  if (form.notes && form.notes.length > 500) errors.notes = 'Keep notes under 500 characters.';
  return errors;
}
export interface ProfileForm { fullName: string; studentId: string; program: string; yearLevel: string; bio?: string; }
export function validateProfileForm(form: ProfileForm): FieldErrors<keyof ProfileForm> {
  const errors: FieldErrors<keyof ProfileForm> = {};
  const fullName = form.fullName.trim();
  if (!fullName) errors.fullName = 'Full name is required.';
  else if (fullName.length < 3 || !/[A-Za-z]/.test(fullName) || /^\d+$/.test(fullName)) errors.fullName = 'Enter a valid full name.';
  if (!form.studentId.trim()) errors.studentId = 'Student ID is required.';
  else if (!STUDENT_ID_PATTERN.test(form.studentId.trim())) errors.studentId = 'Student ID must contain exactly 10 digits.';
  if (!form.program.trim()) errors.program = 'Program is required.';
  if (!form.yearLevel.trim()) errors.yearLevel = 'Year level is required.';
  if (form.bio && form.bio.length > 300) errors.bio = 'Keep your bio under 300 characters.';
  return errors;
}
export function hasErrors(errors: Record<string, string | undefined>): boolean { return Object.values(errors).some(Boolean); }
