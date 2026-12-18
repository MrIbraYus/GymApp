# Supabase setup (optional cloud sync)

FitR works fully without this: everything is stored on the device. Adding a Supabase project lets people sign in and sync
their routines, weekly plan, favourites and saved workouts across devices.

1. Create a free project at supabase.com.
2. SQL editor → paste and run `supabase/migrations/0001_user_data.sql` (tables + Row Level Security; safe to re-run).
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

Not included yet: password reset, account deletion, and social sign-in.
