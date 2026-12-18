-- Web Push subscriptions for workout reminders. One row per signed-in user per device.
-- The browser inserts/updates its own row; only the send-reminders Edge Function (service role) reads other rows.
-- Safe to re-run.

create table if not exists public.push_subscriptions (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint      text not null check (char_length(endpoint) <= 1024 and endpoint like 'https://%'),
  p256dh        text not null check (char_length(p256dh) <= 256),
  auth          text not null check (char_length(auth) <= 256),
  enabled       boolean not null default true,
  timezone      text not null default 'UTC' check (char_length(timezone) <= 64),
  reminder_time text not null default '18:00' check (reminder_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  workout_days  smallint[] not null default '{1,3,5}' check (workout_days <@ array[0,1,2,3,4,5,6]::smallint[]),
  last_sent_on  date,
  updated_at    timestamptz not null default now(),
  primary key (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon;

drop policy if exists "owner access" on public.push_subscriptions;
create policy "owner access" on public.push_subscriptions for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- The browser must not be able to forge "already sent today" (last_sent_on) to suppress or force sends. A column-level
-- revoke does nothing while a table-level grant exists, so drop the table-level write grants and re-grant per column.
revoke insert, update on public.push_subscriptions from authenticated;
grant insert (user_id, endpoint, p256dh, auth, enabled, timezone, reminder_time, workout_days, updated_at) on public.push_subscriptions to authenticated;
grant update (p256dh, auth, enabled, timezone, reminder_time, workout_days, updated_at) on public.push_subscriptions to authenticated;
