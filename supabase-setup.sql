-- Run this in Supabase Dashboard > SQL Editor.
-- Add each invited Auth user's UUID here and choose their permitted role.
create table if not exists public.approved_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  role text not null check (role in ('personnel', 'counsellor', 'command'))
);

alter table public.approved_users enable row level security;
revoke all on public.approved_users from anon;
grant select on public.approved_users to authenticated;

drop policy if exists "Users can read their own approval" on public.approved_users;
create policy "Users can read their own approval"
  on public.approved_users for select to authenticated
  using (user_id = (select auth.uid()));

-- Automatically grant self-registered accounts the Personnel role.
-- Counsellor and Command roles remain admin-assigned.
create or replace function public.approve_new_personnel_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.approved_users (user_id, role)
  values (new.id, 'personnel')
  on conflict (user_id) do nothing;
  return new;
end;
$$;

revoke all on function public.approve_new_personnel_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_approved_personnel on auth.users;
create trigger on_auth_user_created_approved_personnel
  after insert on auth.users
  for each row execute function public.approve_new_personnel_user();

-- Example (replace UUID with the invited account's ID from Authentication > Users):
-- insert into public.approved_users (user_id, role)
-- values ('00000000-0000-0000-0000-000000000000', 'personnel')
-- on conflict (user_id) do update set role = excluded.role;
