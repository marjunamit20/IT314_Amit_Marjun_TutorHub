-- TutorHub F17 policy correction for the existing public.bookings table.
-- Run this in Supabase SQL Editor AFTER the current schema has created the tables.
alter table public.bookings enable row level security;

drop policy if exists "Users can view own bookings" on public.bookings;
create policy "Users can view own bookings" on public.bookings
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own bookings" on public.bookings;
create policy "Users can create own bookings" on public.bookings
  for insert to authenticated with check ((select auth.uid()) = user_id);

drop policy if exists "Users can update own bookings" on public.bookings;
create policy "Users can update own bookings" on public.bookings
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users can delete own bookings" on public.bookings;
create policy "Users can delete own bookings" on public.bookings
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Session catalog is readable without signing in, but remains read-only from the app.
drop policy if exists "Signed-in users can view sessions" on public.tutoring_sessions;
drop policy if exists "Anyone can read sessions" on public.tutoring_sessions;
create policy "Anyone can read sessions" on public.tutoring_sessions
  for select to anon, authenticated using (true);
