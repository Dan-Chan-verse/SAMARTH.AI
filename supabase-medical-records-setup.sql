-- Run once in Supabase Dashboard > SQL Editor.
-- This table stores extracted text/values and the Gemini demo summary only.
-- It does not store the uploaded PDF or image.

create table if not exists public.medical_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('annual_evaluation', 'blood_work', 'lipid_profile')),
  test_date date not null,
  extracted_data jsonb not null default '{}'::jsonb,
  prediction text not null,
  processing_status text not null check (
    processing_status in ('screening_data_found', 'no_screening_found', 'needs_clearer_file')
  ),
  model_name text not null,
  created_at timestamptz not null default now()
);

alter table public.medical_records enable row level security;

revoke all on table public.medical_records from anon;
grant select, insert on table public.medical_records to authenticated;

drop policy if exists "Users can read own medical records" on public.medical_records;
create policy "Users can read own medical records"
  on public.medical_records for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can add own medical records" on public.medical_records;
create policy "Users can add own medical records"
  on public.medical_records for insert to authenticated
  with check (auth.uid() = user_id);

create index if not exists medical_records_user_date_idx
  on public.medical_records (user_id, test_date desc, created_at desc);

-- Keep only each user's five newest records in the database.
-- This also trims any existing history beyond the newest five when this file is run.
create or replace function public.keep_five_medical_records_per_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(new.user_id::text, 0)
  );

  delete from public.medical_records
  where user_id = new.user_id
    and id not in (
      select id
      from public.medical_records
      where user_id = new.user_id
      order by created_at desc, id desc
      limit 5
    );

  return new;
end;
$$;

drop trigger if exists keep_five_medical_records_per_user
  on public.medical_records;
create trigger keep_five_medical_records_per_user
  after insert on public.medical_records
  for each row execute function public.keep_five_medical_records_per_user();

with ranked_records as (
  select id,
         row_number() over (
           partition by user_id
           order by created_at desc, id desc
         ) as record_rank
  from public.medical_records
)
delete from public.medical_records as records
using ranked_records
where records.id = ranked_records.id
  and ranked_records.record_rank > 5;
