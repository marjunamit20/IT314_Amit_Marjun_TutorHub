# TutorHub Demo Video Script

Target length: **5–7 minutes**. Record on a phone with Expo Go (or on the APK once built).

## Before recording

1. Run `npm install` and `npx expo start` (add Supabase keys to `.env` and restart with `-c` if you want to demo Supabase mode).
2. Register your own account before recording. There is no default or demo account.
3. Clear old bookings if you want a clean My Bookings screen.
4. On an emulator, set a mock location near a room so check-in can succeed, for example `8.4854, 124.6479` (Library Study Room 2). You can also show a failed check-in first by using a far location.

## Script

| Time | Section | What to show | What to say |
| --- | --- | --- | --- |
| 0:00–0:20 | Intro | App icon, splash screen, Login screen | "This is TutorHub, a campus peer tutoring app built with React Native, Expo, TypeScript, and Supabase." |
| 0:20–0:50 | Register and login | Register a new student, then log out and log in with those credentials. Point out validation errors (empty fields, bad email, short password). | "Registration validates the student ID, email, and password. The session persists after closing and reopening the app." |
| 0:50–1:40 | Sessions list | Show the 8 sessions. Type a subject or tutor in search. Tap a category chip. Show the empty state with "Clear filters". Pull to refresh. | "Sessions can be searched by subject or tutor and filtered by category. Empty, loading, and error states are handled." |
| 1:40–2:10 | Session details | Open a session. Show tutor, rating, schedule, room, capacity bar, description, and check-in note. | "Each session shows when and where it meets and how many seats are left." |
| 2:10–3:10 | Book a session | Tap "Book this session". Submit with empty fields to show validation. Fill in topic and confirm. Show the confirmation dialog and the reminder note. | "Student ID and topic are required. The app checks duplicates, schedule conflicts, and capacity before saving." |
| 3:10–3:45 | Duplicate guard | Open the same session again. Show that the button says "Already booked" and the warning appears. | "The app prevents duplicate bookings for the same session." |
| 3:45–4:35 | Conflict guard (original enhancement) | Open a session whose time overlaps the booked one and go to its booking form. Show the conflict warning naming the existing booking. | "This is Smart Schedule Guard: the booking form detects an overlapping schedule and explains the conflict before the student submits." |
| 4:35–5:20 | My Bookings, cancel | Open My Bookings. Show status badge and booking details. Cancel the booking. Show it becomes "Cancelled" and the session seats update. | "Bookings update automatically. Cancelling releases the seat and removes the reminder." |
| 5:20–6:10 | Check-in and reminder | Book again, open My Bookings, tap "Check in". Show the too-far message, then the success message from a nearby location. Show the checked-in badge. | "Check-in only works within 200 meters of the room. The app asks for location permission and handles denial." |
| 6:10–6:50 | Profile | Open Profile. Change the photo from Gallery and/or Camera. Edit program or bio and save. Log out and log back in. | "Students can update their information, choose a photo from the gallery, or take one with the camera." |
| 6:50–7:10 | Wrap-up | Show the README architecture or `supabase/schema.sql` briefly. | "The backend uses Supabase with Row Level Security so students can only access their own profile and bookings." |

## Backup talking points

- **Security**: RLS policies on `profiles`, `tutoring_sessions`, and `bookings`; the app only uses the publishable key.
- **Testing**: `npm test` runs 80 tests; `npx tsc --noEmit` passes.
- **Build**: `eas build -p android --profile preview` creates the APK (show the EAS dashboard link after you run it).
