-- In Supabase: SQL Editor -> New query -> einfügen -> Run
create table public.app_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.app_data enable row level security;
create policy "eigene Daten" on public.app_data for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
