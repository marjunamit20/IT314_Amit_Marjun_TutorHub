export type Category =
  | 'Mathematics'
  | 'Science'
  | 'Programming'
  | 'Languages'
  | 'Business'
  | 'Engineering';

export interface Tutor {
  id: string;
  name: string;
  department: string;
  rating: number;
  avatarColor: string;
}

/** A peer tutoring session offered on campus. */
export interface TutoringSession {
  id: string;
  title: string;
  subject: string;
  category: Category;
  description: string;
  tutor: Tutor;
  /** 0 = Sunday ... 6 = Saturday (matches JavaScript Date.getDay). */
  dayOfWeek: number;
  /** 24-hour time in HH:mm format. */
  startTime: string;
  endTime: string;
  room: string;
  building: string;
  latitude: number;
  longitude: number;
  capacity: number;
  enrolled: number;
  createdAt: string;
}

export type BookingStatus = 'confirmed' | 'cancelled' | 'completed';

export interface Booking {
  id: string;
  sessionId: string;
  userId: string;
  studentId: string;
  topic: string;
  notes: string | null;
  status: BookingStatus;
  checkedInAt: string | null;
  checkInDistanceM: number | null;
  reminderId: string | null;
  createdAt: string;
  updatedAt: string;
  /** Session details joined with the booking. */
  session: TutoringSession;
}

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  studentId: string;
  program: string;
  yearLevel: string;
  avatarUrl: string | null;
  bio: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The signed-in user as known by the auth layer. */
export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  studentId: string;
}

export interface BookingInput {
  sessionId: string;
  studentId: string;
  topic: string;
  notes?: string;
}
