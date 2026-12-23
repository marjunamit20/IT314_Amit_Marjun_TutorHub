# TutorHub Submission Checklist

## Code and repository

- [x] Expo TypeScript project with React Navigation 7, Zustand, TanStack Query, Supabase, AsyncStorage
- [x] Folder structure: `components`, `screens`, `navigation`, `services`, `hooks`, `stores`, `contexts`, `types`, `data`, `utils`, `theme`
- [x] 8 screens: Splash, Login, Register, Sessions, Session Details, Book Session, My Bookings, Profile
- [x] Bottom tabs: Sessions, My Bookings, Profile
- [x] `.gitignore` includes `.env`, `node_modules/`, `.expo/`, `dist/`
- [x] `.env.example` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- [x] At least 25 meaningful Git commits
- [x] No real keys committed to Git

## Database

- [ ] Supabase project created (your account)
- [ ] `supabase/schema.sql` run once in the SQL editor
- [ ] 8 sample sessions visible in `tutoring_sessions`
- [ ] RLS enabled on `profiles`, `tutoring_sessions`, `bookings`
- [ ] `avatars` bucket created with folder-based policies
- [ ] Local `.env` filled with your project URL and publishable key (not committed)

## Checks

- [x] `npx tsc --noEmit` passes
- [x] `npm test` passes (11 suites, 80 tests)
- [x] Android JS bundle exports with `npx expo export --platform android`
- [ ] App opened on a phone or emulator with Expo Go and all screens checked
- [ ] Supabase mode tested with a real account (register, login, book, cancel, profile, avatar upload)
- [ ] Local mode tested (register, login, booking, conflict warning, check-in)
- [ ] Location check-in tested inside and outside 200 m
- [ ] Reminder notification observed on a development/preview build

## Build and release

- [ ] `eas login` done with your Expo account
- [ ] `eas init` run (adds `extra.eas.projectId` to `app.json`)
- [ ] `eas build -p android --profile preview` finished
- [ ] APK installed on a device from the EAS link
- [ ] APK link added to the submission document

## Documentation and demo

- [ ] `README.md` reviewed and updated with your name, section, and instructor
- [ ] Demo video recorded using `docs/DEMO_VIDEO.md`
- [ ] `docs/CODE_GUIDE.md` reviewed so you can explain the code
- [ ] Demo video uploaded and link added
- [ ] Screenshots added (optional)
- [ ] Repository pushed to GitHub (only if you choose to make it public)
- [ ] Submission form / LMS upload completed
