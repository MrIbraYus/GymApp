# Deploying and operating FitR

## Hosting (GitHub Pages)
1. Repository → Settings → Pages → **Source: GitHub Actions**.
2. Every push to `main` (or the development branch named in `.github/workflows/deploy.yml`) runs type check, tests and build, then publishes `dist/`.
3. The app lives at `https://<user>.github.io/<repo>/`. The base path comes from `VITE_BASE` (default `/GymApp/`); change it if the repository name changes.

## Optional cloud features
Set these as repository **variables** (Settings → Secrets and variables → Actions → Variables); they are public by design:
`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`.
Setup, migrations (0001 data, 0002 push, 0003 delete account), the reminder function and its schedule: `supabase/README.md`.
Without them the app is fully usable and stores everything on the device.

## Adding or replacing an exercise video
1. Generate the clip (see `video-production/README.md`). Silent or not does not matter; audio is stripped.
2. `npm run videos:process -- <exercise-id> <raw.mp4>` trims to a perfect loop, writes MP4 + WebM + poster, records the shape and a content hash.
3. `npm run videos:check` then watch it. When it is right: `npm run videos:approve -- <exercise-id>`. Unapproved clips never show in the app.
4. Commit and push. Phones fetch the new clip automatically because its URL carries the hash; saved offline copies are refreshed the next time *Download for offline* is used.

## Release checklist
- [ ] `npx tsc -b && npx vitest run && npm run build` are clean.
- [ ] `npm run videos:check` shows no errors.
- [ ] Open the live site on an iPhone, add to Home Screen, and check: onboarding, a full workout, offline (airplane mode), a backup export and restore.
- [ ] If Supabase is configured: sign up on two devices and confirm a routine syncs; run the push verification list.
- [ ] The Discover articles are reviewed by a trusted professional before a public launch.

## Backups and data loss
Without an account, data exists only on the phone and is lost when the app is deleted or the site data is cleared.
*Profile → Your data* exports a backup file and restores one. With an account, data is also kept in Supabase.
