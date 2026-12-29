-- Run once in Supabase Dashboard > SQL Editor.
-- Each authenticated account can read and write only its own profile row.
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  service_id text not null,
  display_name text not null default '',
  unit text not null,
  role text not null check (role in ('Personnel', 'Counsellor', 'Unit Officer')),
  date_of_birth date,
  biological_sex text check (
    biological_sex is null or biological_sex in ('Male', 'Female', 'Other', 'Prefer not to say')
  ),
  height_cm numeric(5, 1),
  weight_kg numeric(5, 1),
  medical_notes text not null default '',
  trusted_contact_name text not null default '',
  trusted_contact_phone text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;
revoke all on public.user_profiles from anon;
grant select, insert, update on public.user_profiles to authenticated;

drop policy if exists "Users read their own profile" on public.user_profiles;
create policy "Users read their own profile"
  on public.user_profiles for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users create their own profile" on public.user_profiles;
create policy "Users create their own profile"
  on public.user_profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "Users update their own profile" on public.user_profiles;
create policy "Users update their own profile"
  on public.user_profiles for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
