# FitR – Fitness Room

Premium installable PWA fitness companion (React + TypeScript + Vite + Tailwind + Framer Motion).
Planned backend: Supabase. Planned hosting: GitHub Pages (`/GymApp/`).

## Status: Milestone 1 complete · exercise library, video player & workout player added (parts of M2/M4)

| # | Milestone | Status |
|---|-----------|--------|
| 1 | Design system, branding, splash, onboarding, navigation, themes | ✅ done |
| 2 | Home dashboard, exercise library, exercise details | ⏳ next |
| 3 | Coach Aibee exercise videos (replaced the 3D approach) | 🟡 pipeline + 1 of 15 clips done |
| 4 | Workout player, timers, planner, routines | ✅ |
| 5 | Supabase auth/DB, offline persistence | 🟡 built; needs your Supabase project to verify (`supabase/README.md`) |
| 6 | Streaks, XP, achievements, challenges | ✅ |
| 7 | Analytics, goals, Discover, monthly reports | ✅ |
| 8 | PWA install, offline mode, update prompt, reminders, offline videos, Web Push | ✅ (push server side awaiting a real Supabase project to verify) |
| 9 | Testing, security review, performance, deployment | ✅ see `docs/SECURITY.md`, `docs/DEPLOYMENT.md` (cloud parts unverified without a Supabase project) |

### What works now (tested in headless Chromium at iPhone 14 size)
- Animated splash → 10-step onboarding (skippable optional steps) → app.
- Dark / Light / System themes, each with its own token set; persisted; follows OS in System mode; no flash on load.
- Animated 5-tab bottom navigation with safe-area handling (hash routing, works on GitHub Pages).
- Home shows today's training/recovery state from your chosen days; Profile edits name, level, days, theme; reset.
- PWA manifest, service worker (prompt-based updates), icons, iOS standalone meta tags.

### Not built yet (honest list)
Coach Aibee appears as character art (`public/coach/`). Animated exercise demos come from per-exercise videos (see `video-production/`).
**Reminders** appear as a card at the top of Home when FitR is opened after the chosen time on a training day. **Phone notifications** are built (Web Push via a Supabase Edge Function on a 15-minute schedule) but need your Supabase project, a VAPID key pair and a scheduled job; see `supabase/README.md`. The server half has not yet been run against a real project, so treat it as untested until the verification list there passes. On iPhone they work only for the installed Home Screen app.

**Offline:** the app shell and data are cached by the service worker. Exercise videos are cached only when you press *Download for offline* in Profile (range requests are enabled so iOS can play them from the cache). Changes made offline sync to Supabase on reconnect when an account is signed in. An in-app banner appears when you are offline or when a new version is ready.

## Develop
```bash
npm install
npm run dev        # http://localhost:5173/GymApp/
npm test           # vitest
npm run build      # tsc + vite build (base /GymApp/, override with VITE_BASE)
npm run preview
NODE_PATH=$(npm root -g) node scripts/make-icons.mjs   # regenerate PWA icons (needs Playwright)
```

## Install on iPhone
Open the deployed URL in Safari → Share → **Add to Home Screen**. Web Push on iOS (16.4+) only works for the installed Home Screen app.


## Exercise videos (Coach Aibee) – video-based demonstrations
Exercise demos are **pre-produced MP4/WebM clips** of Coach Aibee (the earlier 3D-model approach was dropped; it remains in git history).
**No clips exist yet** – the app shows an honest "demo video coming soon" state plus written start/finish positions for each exercise.
- Catalogue is data-driven: `public/data/exercises.json` + `public/data/routines.json` (edit/replace without touching code; later mirrored by Supabase tables).
- Production pack in `video-production/` (master reference sheet, identity/studio/camera spec, per-exercise movement scripts, generated prompts). Pipeline: `npm run videos:prompts` → generate → `videos:process -- <id> <raw>` → human review → `videos:approve -- <id>`; `videos:check` validates everything. Clips are **hidden until approved**.
- `ExerciseVideo` component: muted, looping, `playsInline`, poster while loading, plays only when visible, pauses when the tab is hidden or reduced-motion is on, static fallback on error. No sound, no GIF.
- Workout player (`/play/:routineId`, or `/play/ex:<exerciseId>` for a single exercise): exercise N of M, target reps/duration, set tracker, rep stepper, timed-set countdown, rest timer (+15 s / skip), pause/resume, previous/next/skip/restart, end-with-confirmation, summary with private notes. **A workout is only saved when you tap "Save workout"** (idempotent by id).
- Logic lives in `src/lib/workoutSession.ts` (pure reducer, unit-tested). Sound effects are synthesized with Web Audio (toggle in Profile); no music is bundled – a licensed/royalty-free soundtrack would need to be supplied.
- Tested: unit tests (`npm test`), and a headless-Chromium iPhone-14 run of search → filter → detail → player → rest → pause → complete → save, both with no videos (fallback) and with a synthetic test clip kept outside the repo (video path: muted, loop, inline, poster).
- Not done yet: offline caching of videos (planned with the PWA milestone), Supabase-backed catalogue and cloud sync of custom routines and the weekly plan (both are stored on-device for now).

## Routine builder & weekly planner
- **Workouts → Create routine** (`/builder/new`): name, add exercises from the library, set sets / reps or seconds / rest, reorder, remove, edit and delete. Validation and safe ranges live in `src/lib/planner.ts` (unit-tested).
- **Weekly plan** (`/planner`, Monday-first): up to 3 workouts per day, built-in or your own. Saved workouts tick the planned entry off for that day; Home shows today's planned workout. Deleting a routine removes it from the plan.
- Data is stored on the device (`fitr-plans`, zustand persist). It will be mirrored to Supabase in the sync milestone.

## Cloud sync (Supabase, optional)
Email/password sign-in and sync are implemented but **have not been tested against a live Supabase project** (none was available while building). The merge/sync logic is unit-tested with a fake backend; the real database calls and auth flows need to be verified once you add your project. Without `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` the app runs local-only and the Profile screen says so. Setup: `supabase/README.md`.

## Streaks, XP, achievements & challenges
All derived from saved workouts in `src/lib/progress.ts` (unit-tested), so they stay consistent and sync with the history.
- **Streaks:** day streak (stays alive until today ends) and a week streak based on your weekly goal from Profile. No loss warnings or guilt messaging.
- **XP/levels:** 20 + 2/set (max 30 sets) + 1/min (max 45) per saved workout, max 3 workouts a day count, so it can't be farmed.
- **Achievements:** 12, shown with progress; unlock only after you save the workout.
- **Challenges:** opt-in, time-boxed goals from `public/data/challenges.json`; joined state is stored on-device only (not synced yet).

## Insights, goals, reports & Discover content
- **Insights** (`/insights`): 4/12-week trend (minutes or workouts), this month by muscle group, personal bests (most reps / longest hold), optional weekly goals (workouts, minutes). Logic in `src/lib/analytics.ts` (unit-tested).
- **Report** (`/report`): weekly or monthly recap with previous-period comparison, most-done exercises and focus; "Share summary" uses the native share sheet or copies to the clipboard.
- **Discover → Learn**: short articles from `public/data/discover.json` (data-driven, cached for offline). General information with a medical disclaimer, not medical advice.
- **Export my data** (Profile): downloads routines, plan, workouts, goals and settings as JSON.
- Goals and challenge membership are stored on-device; they are not part of cloud sync yet.
