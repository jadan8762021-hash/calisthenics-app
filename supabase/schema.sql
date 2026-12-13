-- Rings Strength (public calisthenics app) — Supabase schema
-- Run this once in your Supabase project: Dashboard -> SQL Editor -> New query -> paste -> Run.
--
-- Security model:
--   * The frontend uses only the browser-safe publishable key.
--   * Row Level Security (RLS) is enabled on every table.
--   * Policies allow each authenticated user to read/write ONLY their own rows
--     (auth.uid() = user id). There is no public/anon access to user data.
--   * Explicit GRANTs expose the tables to the Data API for the
--     `authenticated` role only; RLS then filters rows per user.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Athlete',
  bodyweight numeric check (bodyweight is null or bodyweight > 0),
  unit text not null default 'lb' check (unit in ('lb', 'kg')),
  goals text[] not null default '{}',
  equipment text[] not null default '{}',
  experience text not null default 'Intermediate',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- schedules
create table if not exists public.schedules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  days int[] not null default '{}',
  focus text not null default 'balanced',
  goal_emphasis text not null default 'iron-cross',
  sessions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------- workout logs
create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  exercise_name text not null,
  reps int check (reps is null or reps > 0),
  hold_seconds int check (hold_seconds is null or hold_seconds > 0),
  setup text,
  weight_used numeric,
  effective_load numeric,
  percent_bw numeric,
  unit text,
  created_at timestamptz not null default now()
);
create index if not exists workout_logs_user_created_idx
  on public.workout_logs (user_id, created_at desc);

-- ----------------------------------------------------------- exercise state
create table if not exists public.exercise_state (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  exercise_id text not null,
  status text not null default 'none' check (status in ('none', 'working', 'mastered')),
  updated_at timestamptz not null default now(),
  unique (user_id, exercise_id)
);

-- ------------------------------------------------------ Row Level Security
alter table public.profiles enable row level security;
alter table public.schedules enable row level security;
alter table public.workout_logs enable row level security;
alter table public.exercise_state enable row level security;

-- profiles: the row id IS the user id
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated using (auth.uid() = id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (auth.uid() = id);

-- schedules
drop policy if exists "schedules_select_own" on public.schedules;
create policy "schedules_select_own" on public.schedules
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "schedules_insert_own" on public.schedules;
create policy "schedules_insert_own" on public.schedules
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "schedules_update_own" on public.schedules;
create policy "schedules_update_own" on public.schedules
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "schedules_delete_own" on public.schedules;
create policy "schedules_delete_own" on public.schedules
  for delete to authenticated using (auth.uid() = user_id);

-- workout_logs
drop policy if exists "workout_logs_select_own" on public.workout_logs;
create policy "workout_logs_select_own" on public.workout_logs
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "workout_logs_insert_own" on public.workout_logs;
create policy "workout_logs_insert_own" on public.workout_logs
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "workout_logs_update_own" on public.workout_logs;
create policy "workout_logs_update_own" on public.workout_logs
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "workout_logs_delete_own" on public.workout_logs;
create policy "workout_logs_delete_own" on public.workout_logs
  for delete to authenticated using (auth.uid() = user_id);

-- exercise_state
drop policy if exists "exercise_state_select_own" on public.exercise_state;
create policy "exercise_state_select_own" on public.exercise_state
  for select to authenticated using (auth.uid() = user_id);
drop policy if exists "exercise_state_insert_own" on public.exercise_state;
create policy "exercise_state_insert_own" on public.exercise_state
  for insert to authenticated with check (auth.uid() = user_id);
drop policy if exists "exercise_state_update_own" on public.exercise_state;
create policy "exercise_state_update_own" on public.exercise_state
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "exercise_state_delete_own" on public.exercise_state;
create policy "exercise_state_delete_own" on public.exercise_state
  for delete to authenticated using (auth.uid() = user_id);

-- ------------------------------------------------------------ Data API grants
-- Newer Supabase projects do not expose new public tables to the Data API
-- automatically, so grant explicitly — authenticated role only, never anon.
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.schedules to authenticated;
grant select, insert, update, delete on public.workout_logs to authenticated;
grant select, insert, update, delete on public.exercise_state to authenticated;
revoke all on public.profiles from anon;
revoke all on public.schedules from anon;
revoke all on public.workout_logs from anon;
revoke all on public.exercise_state from anon;
