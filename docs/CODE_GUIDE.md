# TutorHub Code Guide (for your demo and oral defense)

This guide explains the important parts of the code and why they are built that way.

## 1. How data flows through the app

```
Screen  ->  TanStack Query hook (src/hooks)  ->  Service (src/services)  ->  Supabase or AsyncStorage
```

- **Screens** only show data and call hooks. They do not call Supabase directly.
- **Hooks** (`useSessions`, `useBookings`, `useProfile`) cache data, track loading/error states, and refresh lists after a change.
- **Services** contain all data access. Each service checks `supabase`: if a Supabase client exists, it talks to PostgreSQL; if not, it uses AsyncStorage and the sample data.

Why this matters: one screen change never requires rewriting the data layer, and the app can be demonstrated without a live backend.

## 2. Two modes: local mode and Supabase mode

`src/services/supabase.ts` reads `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. If either is missing or still has `YOUR_`, `supabase` is `null` and `isSupabaseConfigured` is `false`.

- **Local mode**: `authService` keeps users and the current session in AsyncStorage; bookings are saved in AsyncStorage; sessions come from `src/data/sessions.ts`. There are no default or demo accounts: every user must register before logging in.
- **Supabase mode**: auth uses `supabase.auth` (the session is stored in AsyncStorage and refreshed automatically), sessions come from the `tutoring_sessions` table, bookings and profiles come from PostgreSQL.

The login screen and profile screen both show which mode is active.

## 3. Authentication and protected screens

1. `AuthProvider` calls `useAuthStore.initialize()` when the app starts.
2. `initialize` asks `authService.getCurrentUser()` for a saved session and sets `status` to `authenticated` or `unauthenticated`.
3. `RootNavigator` shows `SplashScreen` while `status === 'loading'`. Then it shows either the auth stack (Login/Register) or the main tabs.
4. After `login` or `register` succeeds, the store updates and React Navigation switches stacks automatically. There is no manual "navigate to home" call.
5. Logging out clears the session, the store, and the TanStack Query cache, so the next student cannot see the previous student's data.

## 4. The booking guard (original enhancement)

File: `src/utils/bookingRules.ts` — `getBookingBlockMessage(candidate, bookings)`.

It checks in this order:

1. **Duplicate** — `hasDuplicateBooking`: is there already a confirmed booking for this session?
2. **Conflict** — `findConflictingBooking`: does any other confirmed booking overlap in day and time?
3. **Capacity** — is `enrolled >= capacity`?

`doSchedulesOverlap` converts `"HH:mm"` to minutes and returns `aStart < bEnd && bStart < aEnd`. Touching sessions (10:00–12:00 and 12:00–14:00) are allowed. Cancelled bookings never block a new one, so a student can cancel and rebook.

Where it is used:
- **BookSessionScreen** shows the reason live (duplicate, conflict with the session title, or full) and disables the confirm button.
- **useBookingActions.createBooking** calls the same function again before saving, so the rule still holds if data changed while the form was open.
- **Database** adds a second layer: a unique partial index on `(user_id, session_id) WHERE status = 'confirmed'` blocks duplicates, and `handle_booking_enrollment` blocks full sessions and updates `enrolled`.

## 5. Booking lifecycle and automatic updates

`createBooking`, `cancelBooking`, and `checkIn` are TanStack Query mutations in `src/hooks/useBookings.ts`.

- After a successful mutation, they call `invalidateQueries` for `['bookings', userId]` and `['sessions']`.
- Invalidation marks cached data stale and refetches it, so My Bookings, seat counts, and session details update without manual refresh.
- In local mode, `sessionService.fetchSessions` adds the number of the user's confirmed local bookings to each session's `enrolled`, so seat counts behave like the database trigger.
- Cancelling also cancels the scheduled reminder (`cancelSessionReminder`).

## 6. Check-in within 200 meters

Files: `src/utils/location.ts`, `src/services/locationService.ts`.

1. `requestForegroundPermissionsAsync()` asks for location permission.
2. `getCurrentPositionAsync()` reads the device position.
3. `haversineDistance` computes the great-circle distance between the student and the room's latitude/longitude.
4. If the distance is ≤ 200 m, the booking is updated with `checkedInAt` and `checkInDistanceM` (an integer 0–200, enforced by a database check constraint). Otherwise the app shows how far away the student is.

Permission denied and GPS errors return their own status values so the screen can show a specific message.

## 7. Local reminders

File: `src/services/notificationService.ts`.

- After a booking is created, `scheduleSessionReminder` calculates the next occurrence of the session (`getNextOccurrence`) and schedules a local notification 30 minutes before it.
- The reminder identifier is `booking-<bookingId>` and is saved on the booking row.
- If permission is denied, the session is too soon, or the device cannot schedule notifications, the booking still succeeds and the user sees a short message.
- Android needs a notification channel, which is created with `setNotificationChannelAsync`.

## 8. Profile photo

Flow: `ProfileScreen` → `expo-image-picker` → `useProfileActions.uploadAvatar` → `profileService.uploadAvatar` → `profileService.saveProfile`.

- Gallery: `requestMediaLibraryPermissionsAsync` then `launchImageLibraryAsync`.
- Camera: `requestCameraPermissionsAsync` then `launchCameraAsync`.
- If a user denies permission, the app shows an explanation instead of failing silently.
- Supabase mode uploads to the public `avatars` bucket under `<user-id>/avatar-<time>.jpg` and stores the public URL in `profiles.avatar_url`.
- Local mode stores the picked local URI in the profile in AsyncStorage.

## 9. Database security (RLS)

`schema.sql` enables Row Level Security on all tables.

- Private data uses owner checks: `auth.uid() = id` for profiles and `auth.uid() = user_id` for bookings.
- There is no "always true" policy on profiles or bookings.
- `tutoring_sessions` is readable by signed-in users, and has no client write policies.
- Bookings have no DELETE policy; students cancel by setting `status = 'cancelled'`.
- A trigger stops anyone from changing a booking's `user_id` or `session_id` after creation.
- Avatar storage policies compare the first folder name with `auth.uid()`.
- The client only ever receives the publishable key. The service role key is never used in the app.

## 10. State management

- **Zustand** holds client state: `authStore` (user and auth status), `filterStore` (search text and selected category, kept when switching tabs), `bookingDraftStore` (topic/notes while the form is open).
- **TanStack Query** holds server state: sessions, bookings, and profile. It handles caching, retries, refetching, and loading/error flags.
- Keeping these separate avoids putting server data into a global store by hand.

## 11. Testing strategy

- Pure logic lives in `src/utils/` so it can be tested without React: schedule overlap, conflict detection, validation, booking rules, Haversine distance.
- Service tests use the official AsyncStorage mock to test the real local-mode flows (register → login → profile, booking → cancel → seat count).
- Component tests use React Native Testing Library for `SessionCard`, `AppButton`, `AppInput`, and `ErrorBoundary`.
- `ErrorBoundary` wraps the whole app, so a render error shows a friendly screen with a "Try again" button instead of a white screen.

## 12. Questions you may be asked

**Why React Navigation instead of Expo Router?**
The project requirement asks for React Navigation 7. The app uses a native stack for auth and session screens, and bottom tabs for the three main sections.

**Why keep sample sessions in the app as well as in the database?**
They let the app run in local mode without a backend. The IDs and details match `schema.sql`, so switching to Supabase does not change the UI.

**How do you stop one student from seeing another student's bookings?**
The bookings SELECT policy requires `auth.uid() = user_id`, so PostgreSQL returns only the caller's rows even if the client asks for all bookings.

**What happens if two students book the last seat at the same time?**
The trigger locks the session row with `FOR UPDATE`, checks `enrolled < capacity`, and increments the count, so the second booking is rejected.

**How is the 200 m check-in enforced?**
On the device, `haversineDistance` compares the GPS position with the room. On the server, the check constraint allows `check_in_distance_m` only between 0 and 200.

**What happens when permissions are denied?**
Login and booking still work. Reminders are skipped with a message, and check-in shows a message explaining that location permission is needed.
