# TutorHub – Campus Peer Tutoring App

**IT313 Performance Innovative Task** · React Native + Expo + TypeScript + Supabase

TutorHub is a mobile app where students find peer tutoring sessions on campus, book a seat, check in at the room, and keep their student profile up to date.

---

## Features

### Authentication
- Register with full name, student ID, program, email, and password.
- Log in and log out. There are no default, demo, or pre-seeded accounts. Every user must register first.
- Authentication uses Supabase Auth when Supabase keys are set.
- Session persists across app restarts (Supabase session or AsyncStorage in local mode).
- Input validation with clear inline error messages.

### Tutoring Sessions
- Eight sample tutoring sessions (same data in `src/data/sessions.ts` and `supabase/schema.sql`).
- Search by subject, title, tutor, or room.
- Filter by category: Mathematics, Science, Programming, Languages, Business, Engineering.
- Session cards show tutor, rating, schedule, room, seats left, and capacity bar.
- Session details show the full description, schedule, location, capacity, and booking actions.
- Loading, empty, error (with retry), and pull-to-refresh states.

### Booking System
- Book a session with required **student ID** and **topic** (optional notes).
- Required-field validation on the form.
- **Duplicate check**: one confirmed booking per session.
- **Schedule conflict check**: blocks a booking that overlaps another confirmed booking.
- **Capacity check**: full sessions cannot be booked.
- Booking status badges: Confirmed, Cancelled, Checked in.
- Cancel a booking with a confirmation dialog; the seat is released and the reminder is removed.
- My Bookings updates automatically after every booking action (TanStack Query invalidation).

### Profile
- Shows student information: name, student ID, program, year level, bio, email.
- Profile photo from the gallery (`expo-image-picker`).
- Profile photo from the camera (`expo-image-picker`).
- Saves profile details and photo.
- Logs out and clears cached data.

### Device Features
- Requests foreground location permission (`expo-location`).
- **Check-in** succeeds only when the student is within **200 meters** of the tutoring room (Haversine distance in `src/utils/location.ts`).
- Shows a clear message when the student is too far, permission is denied, or location is unavailable.
- **Local session reminder** scheduled 30 minutes before the next session (`expo-notifications`).
- Permission denial is handled with friendly messages; the booking still succeeds without a reminder.

### Original Enhancement – "Smart Schedule Guard"
TutorHub does more than store a booking. Before a booking is saved, the client runs a three-step guard in `src/utils/bookingRules.ts`:

1. **Duplicate guard** – has the student already booked this session?
2. **Conflict guard** – does the session time overlap any other confirmed booking? (touching times such as 10:00–12:00 and 12:00–14:00 are allowed)
3. **Capacity guard** – is the session full?

The same rule is shown live on the booking form and re-checked in `useBookingActions` before saving. The database enforces capacity and duplicates again with a unique partial index and a trigger. Check-in adds a location proof (distance in meters, stored with the booking), and a local reminder closes the loop before the session starts.

---

## Tech Stack

| Area | Technology |
| --- | --- |
| Framework | React Native 0.88, Expo SDK 58, TypeScript |
| Navigation | React Navigation 7 (native stack + bottom tabs) |
| Client state | Zustand |
| Server state | TanStack Query v5 |
| Backend | Supabase Auth, Supabase PostgreSQL, Supabase Storage |
| Local persistence | AsyncStorage |
| Device APIs | Expo Image Picker, Expo Location, Expo Notifications |
| Testing | Jest (jest-expo), React Native Testing Library |
| Build | EAS Build (APK preview profile) |

---

## Screens and Navigation

```
RootNavigator
├── SplashScreen          (shown while the saved session is restored)
├── AuthStack             (when logged out)
│   ├── Login
│   └── Register
└── MainTabs              (when logged in)
    ├── Sessions tab (SessionsStack)
    │   ├── Sessions
    │   ├── Session Details
    │   └── Book Session
    ├── My Bookings tab
    └── Profile tab
```

---

## Getting Started

### Requirements
- Node.js 20+ (built and tested with Node 24)
- npm
- Expo Go app on your phone, or an Android emulator
- A Supabase project (needed for Supabase Auth, cloud data, and profile photo upload; see "Supabase mode")

### Install and run

```bash
npm install
npx expo start
```

Then scan the QR code with Expo Go (Android) or the Camera app (iOS), or press `a` for Android emulator.

### Local mode (no backend)

If `.env` is missing or still contains placeholder values, TutorHub runs in **local mode**:

- Accounts, profiles, bookings, and the avatar URI are stored in AsyncStorage on the device.
- The 8 sample sessions are loaded from `src/data/sessions.ts`.
- There are no default accounts and no automatic login. Register your own account on the Register screen, then log in with those credentials.

Bookings, conflicts, cancel, check-in, and profile saving all work in local mode.

> Local mode stores the account password in AsyncStorage and does not use Supabase Auth. Set the Supabase keys below to use Supabase Auth for real accounts.

### Supabase mode

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste the whole of [`supabase/schema.sql`](supabase/schema.sql), and run it. This creates the tables, indexes, triggers, Row Level Security policies, the `avatars` storage bucket, and the 8 sample sessions.
3. In **Project Settings → API**, copy the **Project URL** and the **publishable (anon) key**.
4. Copy `.env.example` to `.env` and fill in:

   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   ```

5. Restart Metro with a clean cache: `npx expo start -c`.

Notes:
- Only the **publishable key** belongs in the app. Never put the service role key in `.env` or in the app.
- `.env` is in `.gitignore` and must not be committed.
- For fast testing, you can turn off **Confirm email** in Supabase → Authentication → Providers → Email. If it is on, the app tells the user to confirm their email before logging in.

---

## Database Design

See [`supabase/schema.sql`](supabase/schema.sql) for the full SQL.

### Tables

| Table | Purpose | Key columns |
| --- | --- | --- |
| `profiles` | One row per student | `id` (PK, FK → `auth.users`), `full_name`, `email`, `student_id`, `program`, `year_level`, `avatar_url`, `bio`, timestamps |
| `tutoring_sessions` | Tutoring session catalog | `id` (PK), title/subject/category, tutor fields, `day_of_week`, `start_time`, `end_time`, room/building, `latitude`, `longitude`, `capacity`, `enrolled`, timestamps |
| `bookings` | Student bookings | `id` (PK), `user_id` (FK → `auth.users`), `session_id` (FK → `tutoring_sessions`), `student_id`, `topic`, `notes`, `status`, `checked_in_at`, `check_in_distance_m`, `reminder_id`, timestamps |

### Security (Row Level Security)

RLS is enabled on all three tables. There are no unrestricted ("always true") policies on private data.

| Table | Policy | Rule |
| --- | --- | --- |
| `profiles` | SELECT / INSERT / UPDATE | `auth.uid() = id` (owner only) |
| `tutoring_sessions` | SELECT | signed-in users only; no client INSERT/UPDATE/DELETE policy |
| `bookings` | SELECT / UPDATE | `auth.uid() = user_id` (owner only) |
| `bookings` | INSERT | `auth.uid() = user_id` and `status = 'confirmed'` |
| `bookings` | DELETE | no policy – cancel by changing `status` |

Storage (`avatars` bucket): public read for profile photos; uploads, updates, and deletes are allowed only inside a folder named with the user's own id (`avatars/<user-id>/...`).

### Triggers and constraints
- `handle_new_user` creates a profile row after sign-up.
- `handle_booking_enrollment` increases/decreases `tutoring_sessions.enrolled` and rejects bookings for full sessions.
- `bookings_one_confirmed_per_session_idx` (unique partial index) prevents duplicate confirmed bookings.
- `prevent_booking_reassignment` stops a booking from being moved to another user or session.
- `set_updated_at` keeps `updated_at` current on every table.
- Check constraints validate email-independent fields (category list, rating 0–5, day 0–6, `end_time > start_time`, `enrolled <= capacity`, topic 3–120 chars, check-in distance 0–200 m).

---

## Project Structure

```
src/
  components/     Reusable UI: AppButton, AppInput, Card, Badge, Avatar, SearchBar,
                  CategoryFilter, SessionCard, StateViews, ErrorBoundary
  screens/        Splash, Login, Register, Sessions, SessionDetails, BookSession,
                  MyBookings, Profile
  navigation/     RootNavigator, AuthStack, SessionsStack, MainTabs, route types
  services/       supabase client, auth, sessions, bookings, profile, storage,
                  notifications, location
  hooks/          useSessions, useBookings, useProfile (TanStack Query)
  stores/         authStore, filterStore, bookingDraftStore (Zustand)
  contexts/       AuthProvider, QueryProvider
  types/          Shared TypeScript types
  data/           Sample sessions and categories
  utils/          schedule, bookingRules, location, validation
  theme/          Colors, spacing, radius, typography, shadows
supabase/
  schema.sql      Full database setup
__tests__/        Unit and component tests
scripts/
  generate-assets.js  Draws the app icon, splash emblem, and Android icons
docs/
  CODE_GUIDE.md         Explanation of key code and design decisions
  DEMO_VIDEO.md         Demo video script
  SUBMISSION_CHECKLIST.md
```

---

## Testing and Quality Checks

```bash
npx tsc --noEmit     # TypeScript check
npm test             # Jest: 11 suites, 80 tests
```

What the tests cover:
- **Unit tests**: time formatting, schedule overlap, conflict detection, duplicate detection, next occurrence date, email/password/form validation, booking guard rules, Haversine distance and the 200 m radius, session search and category filters.
- **Service tests (local mode)**: register, login, logout, session persistence, duplicate registration, profile save/load, booking create/cancel, ownership checks, check-in fields, and seat count updates.
- **Component tests**: `SessionCard`, `AppButton`, `AppInput`, and `ErrorBoundary` (fallback + retry).

---

## Building an Android APK with EAS

`eas.json` defines three profiles: `development`, `preview` (APK), and `production` (AAB).

```bash
npm install -g eas-cli        # or use: npx eas-cli@latest
eas login                     # your own Expo account
eas init                      # links the project and writes extra.eas.projectId in app.json
eas build -p android --profile preview
```

- The `preview` profile sets `"buildType": "apk"`, so EAS produces an installable APK.
- `eas init` needs your Expo account, so it was **not** run here. No APK has been built yet.
- If you add a `.env` with Supabase keys, set them as EAS environment variables too (or use an `eas.json` `env` block) so the cloud build can read them.

---

## Documentation for Submission

- [Demo video script](docs/DEMO_VIDEO.md)
- [Submission checklist](docs/SUBMISSION_CHECKLIST.md)
- [Code guide for your demo and oral defense](docs/CODE_GUIDE.md)

---

## Known Limitations

- **Expo Go on Android** limits remote push notifications. Local reminders are scheduled through `expo-notifications`; if the device or Expo Go version does not allow them, the app shows a message and the booking still succeeds. Use a development/preview build for full notification support.
- Check-in uses the device's real location. On an emulator, set a mock location near the room coordinates (for example `8.4854, 124.6479` for Library Study Room 2) or test on a physical device.
- Sample session coordinates use the USTP Cagayan de Oro campus area. Change them in `src/data/sessions.ts` and `supabase/schema.sql` to match your campus.
- In local mode the password check is a plain comparison in AsyncStorage. Supabase mode uses Supabase Auth. There are no demo accounts: users must register.
- Screens have not been verified on a physical device or emulator in this environment; TypeScript, Jest, the config, and the Android JS bundle export were verified.
