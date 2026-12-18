# Supabase setup (optional cloud sync)

FitR works fully without this: everything is stored on the device. Adding a Supabase project lets people sign in and sync
their routines, weekly plan, favourites and saved workouts across devices.

1. Create a free project at supabase.com.
2. SQL editor → run `supabase/migrations/0001_user_data.sql` (tables + Row Level Security) and `0003_delete_account.sql` (lets people delete their account from the app). Both are safe to re-run.
3. Authentication → Providers → Email is on by default. Decide whether "Confirm email" stays on (the app handles both).
   Authentication → URL Configuration: set the Site URL to your deployed app URL.
4. Project Settings → API: copy the **Project URL** and the **anon public** key.
5. Local dev: copy `.env.example` to `.env.local` and fill both values, then `npm run dev`.
   GitHub Pages: add them as repository variables `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` for the build (see deploy docs).

Security notes
- Only the **anon** key belongs in the frontend; it is public by design. Never ship the `service_role` key.
- Every table has RLS: a user can only read/write rows where `user_id = auth.uid()`; the `anon` role has no table access.
- Sync rules (`src/lib/syncMerge.ts`): newest edit wins per routine; deletions use tombstones; plan and favourites are last-write-wins;
  saved workouts are merged by id (never overwritten). Signing out keeps local data.

## Phone notifications (workout reminders)

Reminders are sent by a scheduled Edge Function using Web Push. **This server side has not been run against a real project yet**;
the pieces that can be tested without one (scheduling rules, time zones, message text, the service worker's push handler) have tests.
Do these steps, then check it with the verification list at the end.

1. SQL editor → run `supabase/migrations/0002_push_subscriptions.sql`.
2. `npm run push:keys` prints a VAPID key pair. Keep the private key to yourself.
3. Install the Supabase CLI and, from the repo root, link and set secrets (use your own values; never commit them):
   ```
   supabase link --project-ref YOUR-REF
   supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com CRON_SECRET=$(openssl rand -hex 24)
   supabase functions deploy send-reminders --no-verify-jwt
   ```
   (`--no-verify-jwt` is intended: the function rejects any call that lacks the `x-cron-secret` header.)
4. Schedule it every 15 minutes. In the SQL editor (enable the `pg_cron` and `pg_net` extensions under Database → Extensions first),
   replace the three placeholders:
   ```sql
   select cron.schedule('fitr-send-reminders', '*/15 * * * *', $$
     select net.http_post(
       url := 'https://YOUR-REF.supabase.co/functions/v1/send-reminders',
       headers := jsonb_build_object('x-cron-secret', 'YOUR-CRON-SECRET'),
       body := '{}'::jsonb);
   $$);
   ```
5. Add the **public** key as the repository variable `VITE_VAPID_PUBLIC_KEY` (or in `.env.local`) and redeploy.

How it behaves: signed-in people turn on *Profile → Workout reminder → Phone notification*. The device's time zone, reminder time and
training days are stored in `push_subscriptions`. The function sends at most one calm reminder per local day, only on training days,
only within 3 hours after the chosen time, and skips anyone who already saved a workout that day. Expired subscriptions are deleted.
On iPhone this only works for FitR added to the Home Screen (iOS 16.4+). Turning it off or signing out removes the device's row.

Verification list (run once after setup): enable it on a phone; tap *Show a test notification*; in the SQL editor run the `net.http_post`
call by hand and confirm the JSON reply shows `sent: 1` at a time inside the window; confirm a second call the same day sends nothing.

Not included yet: password reset and social sign-in.
