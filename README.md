# FitR – Fitness Room

Premium installable PWA fitness companion (React + TypeScript + Vite + Tailwind + Framer Motion).
Planned backend: Supabase. Planned hosting: GitHub Pages (`/GymApp/`).

## Status: Milestone 1 of 9 complete

| # | Milestone | Status |
|---|-----------|--------|
| 1 | Design system, branding, splash, onboarding, navigation, themes | ✅ done |
| 2 | Home dashboard, exercise library, exercise details | ⏳ next |
| 3 | Blender trainer, GLB integration, first animations | ⏳ |
| 4 | Workout player, timers, planner, routines | ⏳ |
| 5 | Supabase auth/DB, offline persistence | ⏳ |
| 6 | Streaks, XP, achievements, challenges | ⏳ |
| 7 | Analytics, goals, Discover, monthly reports | ⏳ |
| 8 | Push notifications, PWA install, offline sync | ⏳ |
| 9 | Testing, security review, performance, deployment | ⏳ |

### What works now (tested in headless Chromium at iPhone 14 size)
- Animated splash → 10-step onboarding (skippable optional steps) → app.
- Dark / Light / System themes, each with its own token set; persisted; follows OS in System mode; no flash on load.
- Animated 5-tab bottom navigation with safe-area handling (hash routing, works on GitHub Pages).
- Home shows today's training/recovery state from your chosen days; Profile edits name, level, days, theme; reset.
- PWA manifest, service worker (prompt-based updates), icons, iOS standalone meta tags.

### Not built yet (honest list)
Everything beyond the above: exercise library, workout player, 3D trainer (a 2D original “Coach Rio” illustration is the placeholder/fallback until Milestone 3), Supabase, streaks/XP, push, deployment workflow. Workouts/Discover/Progress tabs show a labelled “in development” state.
Reminder settings in onboarding are saved but **not delivered** until Milestone 8.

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
