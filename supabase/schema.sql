-- =============================================================================
-- TutorHub - Supabase schema (idempotent, safe to run more than once)
--
-- HOW TO RUN:
--   Supabase dashboard -> SQL Editor -> New query -> paste this WHOLE file
--   (select all with Ctrl+A first) -> click Run.
--
-- Prerequisites:
--   * Run inside a Supabase project (SQL Editor). Supabase provides the
--     `auth` and `storage` schemas, the `authenticated` role, `auth.users`,
--     `auth.uid()`, `storage.buckets`, `storage.objects`, `storage.foldername`.
--   * No service role key or database password is needed in the app.
--
-- Execution order (each step only needs objects from earlier steps):
--   1. Tables: profiles -> tutoring_sessions -> bookings
--      (bookings references both auth.users and public.tutoring_sessions)
--   2. Verify all tables exist
--   3. Check constraints (only added if missing)
--   4. Indexes (IF NOT EXISTS)
--   5. Trigger functions (CREATE OR REPLACE)
--   6. Triggers (DROP IF EXISTS then CREATE)
--   7. Row Level Security and policies
--   8. Storage bucket and storage policies
--   9. The 8 starter tutoring sessions (ON CONFLICT DO NOTHING)
--  10. Final verification (tables, constraints, row counts)
--
-- Safety:
--   * Never drops a table and never deletes rows.
--   * Existing rows are never overwritten.
--   * All checks are only added when a constraint with that name is missing.
--
-- Note on old error 42710:
--   The old column check `capacity > 0` was unnamed, so PostgreSQL auto-named
--   it `tutoring_sessions_capacity_check`. The named check
--   `enrolled <= capacity` used the same name, which is not allowed.
--   The first check is now named `tutoring_sessions_capacity_positive_check`.
--
-- Note on error 42P01 ("relation public.tutoring_sessions does not exist"):
--   That error means the table was never created. It is not caused by the
--   CREATE TABLE statement itself. It happens when a later statement runs
--   without the table: for example, the old script stopped at the 42710 error
--   before the table was created, or only part of the script was run.
--   This version creates the tables first and checks for them with
--   to_regclass() (which does not throw) in every guarded block.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLES (in dependency order: parents first)
-- -----------------------------------------------------------------------------

-- Parent table 1: one profile per auth user. primary key = auth.users.id.
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  full_name   text not null default '',
  email       text not null default '',
  student_id  text not null default '',
  program     text not null default '',
  year_level  text not null default '1st Year',
  avatar_url  text,
  bio         text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Parent table 2: tutoring sessions offered on campus.
create table if not exists public.tutoring_sessions (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  subject             text not null,
  category            text not null,
  description         text not null default '',
  tutor_id            text not null,
  tutor_name          text not null,
  tutor_department    text not null,
  tutor_rating        numeric(2, 1) not null default 4.5,
  tutor_avatar_color  text not null default '#1D3F72',
  day_of_week         smallint not null,
  start_time          time not null,
  end_time            time not null,
  room                text not null,
  building            text not null,
  latitude            double precision not null,
  longitude           double precision not null,
  capacity            smallint not null,
  enrolled            smallint not null default 0,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- Child table: a booking belongs to one user and one tutoring session.
-- It is created AFTER its two parent tables.
create table if not exists public.bookings (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null references auth.users (id) on delete cascade,
  session_id          uuid not null references public.tutoring_sessions (id) on delete cascade,
  student_id          text not null,
  topic               text not null,
  notes               text,
  status              text not null default 'confirmed',
  checked_in_at       timestamptz,
  check_in_distance_m integer,
  reminder_id         text,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. VERIFY TABLES EXIST (fail with a clear message, not 42P01)
-- -----------------------------------------------------------------------------
do $$
declare
  v_missing text;
begin
  select string_agg(name, ', ')
    into v_missing
    from (values ('public.profiles'), ('public.tutoring_sessions'), ('public.bookings')) as t(name)
    where to_regclass(name) is null;

  if v_missing is not null then
    raise exception 'TutorHub setup stopped: missing table(s): %. Run the whole schema.sql from the first line (Ctrl+A, then Run).', v_missing;
  end if;
  raise notice 'TutorHub: all 3 tables exist.';
end
$$;

-- -----------------------------------------------------------------------------
-- 3. CHECK CONSTRAINTS (added only when that constraint name is missing)
--    to_regclass() is used so a missing table never throws 42P01.
--    Same rules as the original schema.
-- -----------------------------------------------------------------------------
do $$
begin
  if to_regclass('public.profiles') is not null then
    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.profiles') and conname = 'profiles_bio_length'
    ) then
      alter table public.profiles
        add constraint profiles_bio_length check (bio is null or char_length(bio) <= 300);
    end if;
  end if;

  if to_regclass('public.tutoring_sessions') is not null then
    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_category_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_category_check check (
          category in ('Mathematics', 'Science', 'Programming', 'Languages', 'Business', 'Engineering')
        );
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_tutor_rating_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_tutor_rating_check check (tutor_rating between 0 and 5);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_day_of_week_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_day_of_week_check check (day_of_week between 0 and 6);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_latitude_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_latitude_check check (latitude between -90 and 90);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_longitude_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_longitude_check check (longitude between -180 and 180);
    end if;

    -- Renamed from the old auto-name that collided with the next constraint.
    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_capacity_positive_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_capacity_positive_check check (capacity > 0);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_enrolled_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_enrolled_check check (enrolled >= 0);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_time_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_time_check check (end_time > start_time);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.tutoring_sessions') and conname = 'tutoring_sessions_capacity_check'
    ) then
      alter table public.tutoring_sessions
        add constraint tutoring_sessions_capacity_check check (enrolled <= capacity);
    end if;
  end if;

  if to_regclass('public.bookings') is not null then
    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.bookings') and conname = 'bookings_student_id_check'
    ) then
      alter table public.bookings
        add constraint bookings_student_id_check check (char_length(student_id) between 4 and 20);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.bookings') and conname = 'bookings_topic_check'
    ) then
      alter table public.bookings
        add constraint bookings_topic_check check (char_length(topic) between 3 and 120);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.bookings') and conname = 'bookings_notes_check'
    ) then
      alter table public.bookings
        add constraint bookings_notes_check check (notes is null or char_length(notes) <= 500);
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.bookings') and conname = 'bookings_status_check'
    ) then
      alter table public.bookings
        add constraint bookings_status_check check (status in ('confirmed', 'cancelled', 'completed'));
    end if;

    if not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass('public.bookings') and conname = 'bookings_check_in_distance_m_check'
    ) then
      alter table public.bookings
        add constraint bookings_check_in_distance_m_check check (
          check_in_distance_m is null or check_in_distance_m between 0 and 200
        );
    end if;
  end if;
end
$$;

-- -----------------------------------------------------------------------------
-- 4. INDEXES (all IF NOT EXISTS)
-- -----------------------------------------------------------------------------
create index if not exists profiles_email_idx on public.profiles (lower(email));
create index if not exists sessions_category_idx on public.tutoring_sessions (category);
create index if not exists sessions_schedule_idx on public.tutoring_sessions (day_of_week, start_time);
create index if not exists bookings_user_created_idx on public.bookings (user_id, created_at desc);
create index if not exists bookings_session_idx on public.bookings (session_id);

-- A user can hold only ONE confirmed booking per session.
create unique index if not exists bookings_one_confirmed_per_session_idx
  on public.bookings (user_id, session_id)
  where status = 'confirmed';

-- -----------------------------------------------------------------------------
-- 5. TRIGGER FUNCTIONS (CREATE OR REPLACE)
-- -----------------------------------------------------------------------------

-- Keep updated_at fresh on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Create a profile row automatically when a user registers.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, student_id, program)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'student_id', ''),
    coalesce(new.raw_user_meta_data ->> 'program', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- Keep tutoring_sessions.enrolled in sync and reject bookings for full sessions.
create or replace function public.handle_booking_enrollment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_capacity integer;
  v_enrolled integer;
begin
  if tg_op = 'INSERT' then
    if new.status = 'confirmed' then
      select capacity, enrolled into v_capacity, v_enrolled
        from public.tutoring_sessions where id = new.session_id for update;
      if v_capacity is null then
        raise exception 'Tutoring session not found';
      end if;
      if v_enrolled >= v_capacity then
        raise exception 'This session is already full';
      end if;
      update public.tutoring_sessions set enrolled = enrolled + 1 where id = new.session_id;
    end if;
    return new;

  elsif tg_op = 'UPDATE' then
    if old.status = 'confirmed' and new.status <> 'confirmed' then
      update public.tutoring_sessions
        set enrolled = greatest(0, enrolled - 1)
        where id = old.session_id;
    elsif old.status <> 'confirmed' and new.status = 'confirmed' then
      select capacity, enrolled into v_capacity, v_enrolled
        from public.tutoring_sessions where id = new.session_id for update;
      if v_enrolled >= v_capacity then
        raise exception 'This session is already full';
      end if;
      update public.tutoring_sessions set enrolled = enrolled + 1 where id = new.session_id;
    end if;
    return new;

  elsif tg_op = 'DELETE' then
    if old.status = 'confirmed' then
      update public.tutoring_sessions
        set enrolled = greatest(0, enrolled - 1)
        where id = old.session_id;
    end if;
    return old;
  end if;

  return new;
end;
$$;

-- A booking can change status, topic, notes, and check-in fields, but it can
-- never be moved to another user or another session.
create or replace function public.prevent_booking_reassignment()
returns trigger
language plpgsql
as $$
begin
  if new.user_id <> old.user_id or new.session_id <> old.session_id then
    raise exception 'A booking cannot be moved to another user or session';
  end if;
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 6. TRIGGERS (DROP IF EXISTS then CREATE; tables already exist)
-- -----------------------------------------------------------------------------
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists sessions_set_updated_at on public.tutoring_sessions;
create trigger sessions_set_updated_at
  before update on public.tutoring_sessions
  for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists on_booking_enrollment on public.bookings;
create trigger on_booking_enrollment
  after insert or update of status or delete on public.bookings
  for each row execute function public.handle_booking_enrollment();

drop trigger if exists bookings_prevent_reassignment on public.bookings;
create trigger bookings_prevent_reassignment
  before update on public.bookings
  for each row execute function public.prevent_booking_reassignment();

-- -----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.tutoring_sessions enable row level security;
alter table public.bookings enable row level security;

-- profiles: a user can only read, create, and update their OWN profile.
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- tutoring_sessions: read-only catalog for signed-in users.
-- No insert / update / delete policies exist, so clients cannot change sessions.
drop policy if exists "Signed-in users can view sessions" on public.tutoring_sessions;
create policy "Signed-in users can view sessions"
  on public.tutoring_sessions for select
  to authenticated
  using (true);

-- bookings: a user can only read, create, and update their OWN bookings.
drop policy if exists "Users can view own bookings" on public.bookings;
create policy "Users can view own bookings"
  on public.bookings for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can create own bookings" on public.bookings;
create policy "Users can create own bookings"
  on public.bookings for insert
  to authenticated
  with check ((select auth.uid()) = user_id and status = 'confirmed');

drop policy if exists "Users can update own bookings" on public.bookings;
create policy "Users can update own bookings"
  on public.bookings for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- No delete policy for bookings: cancel by updating status instead.
-- Users can delete only their own bookings.
drop policy if exists "Users can delete own bookings" on public.bookings;

create policy "Users can delete own bookings"
  on public.bookings
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
-- -----------------------------------------------------------------------------
-- 8. STORAGE (profile photos)
-- Public bucket "avatars". Users can write only inside a folder named with
-- their own user id, e.g. avatars/<user-id>/avatar-123.jpg.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "Avatar images are publicly readable" on storage.objects;
create policy "Avatar images are publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- -----------------------------------------------------------------------------
-- 9. SAMPLE DATA - the 8 starter tutoring sessions
-- IDs match src/data/sessions.ts so local mode and Supabase mode look the same.
-- Existing rows are never overwritten.
-- -----------------------------------------------------------------------------
insert into public.tutoring_sessions (
  id, title, subject, category, description, tutor_id, tutor_name, tutor_department,
  tutor_rating, tutor_avatar_color, day_of_week, start_time, end_time, room, building,
  latitude, longitude, capacity, enrolled, created_at
) values
(
  '11111111-1111-4111-8111-111111111101', 'Calculus I: Limits & Derivatives', 'Calculus I', 'Mathematics',
  'Work through limit laws, continuity, and derivative rules with guided practice problems. Bring your module exercises and a scientific calculator.',
  't-01', 'Prof. Elena Reyes', 'Mathematics', 4.9, '#1D3F72', 1, '14:00', '16:00',
  'Library Study Room 2', 'Main Library, 2nd Floor', 8.4854, 124.6479, 12, 7, '2026-01-10T08:00:00Z'
),
(
  '11111111-1111-4111-8111-111111111102', 'Organic Chemistry Basics', 'Organic Chemistry', 'Science',
  'Review hydrocarbons, functional groups, and reaction mechanisms. Includes a short drill on naming organic compounds.',
  't-02', 'Dr. Marco Villanueva', 'Chemistry', 4.7, '#1B8A6B', 2, '10:00', '12:00',
  'Science Hall Rm 112', 'Science Hall', 8.4849, 124.6462, 10, 8, '2026-01-10T08:05:00Z'
),
(
  '11111111-1111-4111-8111-111111111103', 'Python Programming for Beginners', 'Python Programming', 'Programming',
  'Learn variables, loops, functions, and lists by building small console programs. Laptops are available in the lab; bring your own if you prefer.',
  't-03', 'Ms. Alyssa Tan', 'Computer Science', 4.8, '#5B3FC4', 3, '13:00', '15:00',
  'IT Center Lab 3', 'IT Center', 8.4861, 124.6472, 15, 11, '2026-01-10T08:10:00Z'
),
(
  '11111111-1111-4111-8111-111111111104', 'Data Structures & Algorithms', 'Data Structures', 'Programming',
  'Practice arrays, linked lists, stacks, queues, and basic sorting algorithms with whiteboard exercises and coding drills.',
  't-04', 'Mr. Daniel Ocampo', 'Computer Science', 4.6, '#2F6FED', 4, '15:00', '17:00',
  'IT Center Lab 1', 'IT Center', 8.4862, 124.6470, 14, 9, '2026-01-10T08:15:00Z'
),
(
  '11111111-1111-4111-8111-111111111105', 'Academic Writing & Research', 'Academic Writing', 'Languages',
  'Build strong thesis statements, organize literature reviews, and cite sources correctly. Bring a draft paragraph for peer feedback.',
  't-05', 'Prof. Grace Lim', 'English & Literature', 4.9, '#B7791F', 5, '09:00', '11:00',
  'Language Lab Rm 108', 'Liberal Arts Building', 8.4850, 124.6485, 12, 5, '2026-01-10T08:20:00Z'
),
(
  '11111111-1111-4111-8111-111111111106', 'Statistics for Engineers', 'Engineering Statistics', 'Engineering',
  'Solve probability, hypothesis testing, and regression problems using engineering examples. Calculator and formula sheet required.',
  't-06', 'Engr. Paolo Santos', 'Civil Engineering', 4.5, '#C9394A', 6, '09:00', '11:00',
  'Engineering Bldg Rm 204', 'Engineering Building', 8.4858, 124.6468, 12, 6, '2026-01-10T08:25:00Z'
),
(
  '11111111-1111-4111-8111-111111111107', 'Physics: Mechanics Problem Solving', 'Physics', 'Science',
  'Tackle kinematics, Newton''s laws, work, and energy with step-by-step problem sets. Best for students preparing for long exams.',
  't-02', 'Dr. Marco Villanueva', 'Chemistry', 4.7, '#1B8A6B', 4, '10:00', '12:00',
  'Science Hall Rm 205', 'Science Hall', 8.4851, 124.6464, 10, 4, '2026-01-10T08:30:00Z'
),
(
  '11111111-1111-4111-8111-111111111108', 'Principles of Accounting', 'Financial Accounting', 'Business',
  'Practice journal entries, the accounting cycle, and financial statement preparation with guided exercises.',
  't-07', 'Ms. Hannah Cruz', 'Accountancy', 4.7, '#1D3F72', 2, '14:00', '16:00',
  'Business Center Rm 305', 'Business Center', 8.4846, 124.6481, 16, 12, '2026-01-10T08:35:00Z'
)
on conflict (id) do nothing;

-- -----------------------------------------------------------------------------
-- 10. FINAL VERIFICATION (clear error if anything is missing; data is kept)
-- -----------------------------------------------------------------------------
do $$
declare
  v_missing_tables text;
  v_missing_checks text;
  v_sessions integer;
  v_bookings integer;
  v_profiles integer;
begin
  select string_agg(name, ', ')
    into v_missing_tables
    from (values ('public.profiles'), ('public.tutoring_sessions'), ('public.bookings')) as t(name)
    where to_regclass(name) is null;

  if v_missing_tables is not null then
    raise exception 'TutorHub verification failed: missing table(s): %', v_missing_tables;
  end if;

  select string_agg(c.name, ', ')
    into v_missing_checks
    from (values
      ('public.profiles', 'profiles_bio_length'),
      ('public.tutoring_sessions', 'tutoring_sessions_category_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_tutor_rating_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_day_of_week_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_latitude_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_longitude_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_capacity_positive_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_enrolled_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_time_check'),
      ('public.tutoring_sessions', 'tutoring_sessions_capacity_check'),
      ('public.bookings', 'bookings_student_id_check'),
      ('public.bookings', 'bookings_topic_check'),
      ('public.bookings', 'bookings_notes_check'),
      ('public.bookings', 'bookings_status_check'),
      ('public.bookings', 'bookings_check_in_distance_m_check')
    ) as c(tbl, name)
    where not exists (
      select 1 from pg_constraint
      where conrelid = to_regclass(c.tbl) and conname = c.name
    );

  if v_missing_checks is not null then
    raise exception 'TutorHub verification failed: missing check constraint(s): %', v_missing_checks;
  end if;

  select count(*)::int into v_sessions from public.tutoring_sessions;
  select count(*)::int into v_bookings from public.bookings;
  select count(*)::int into v_profiles from public.profiles;

  raise notice 'TutorHub schema OK. tables=3 checks=15 sessions=% bookings=% profiles=%', v_sessions, v_bookings, v_profiles;
end
$$;
