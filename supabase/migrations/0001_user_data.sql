-- FitR cloud sync schema. Every table is private to its owner via Row Level Security.
-- Apply in the Supabase SQL editor (or `supabase db push`). Safe to re-run.

create table if not exists public.user_routines (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null check (char_length(id) <= 64),
  data       jsonb not null check (pg_column_size(data) < 65536),
  updated_at timestamptz not null,
  primary key (user_id, id)
);

create table if not exists public.user_tombstones (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  routine_id text not null check (char_length(routine_id) <= 64),
  deleted_at timestamptz not null,
  primary key (user_id, routine_id)
);

create table if not exists public.user_sessions (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  id         text not null check (char_length(id) <= 64),
  started_at timestamptz not null,
  data       jsonb not null check (pg_column_size(data) < 262144),
  primary key (user_id, id)
);

create table if not exists public.user_state (
  user_id              uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  plan                 jsonb not null default '{}'::jsonb check (pg_column_size(plan) < 16384),
  plan_updated_at      timestamptz,
  favourites           jsonb not null default '[]'::jsonb check (pg_column_size(favourites) < 16384),
  favourites_updated_at timestamptz
);

do $$
declare t text;
begin
  foreach t in array array['user_routines','user_tombstones','user_sessions','user_state'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "owner access" on public.%I', t);
    execute format('create policy "owner access" on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
    execute format('revoke all on public.%I from anon', t);
  end loop;
end $$;
