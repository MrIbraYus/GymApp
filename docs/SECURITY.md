# Security review (Milestone 9)

Scope: the FitR web app, its Supabase schema and the reminder Edge Function. Reviewed by reading the code and running the checks below.
**Not covered:** a third-party penetration test, and anything that needs a live Supabase project (see "Not verified").

## What was checked and the result

| Area | Result |
|---|---|
| Secrets in the frontend | None. Only the public Supabase URL and anon key and the public VAPID key are read (`VITE_*`). A search for `service_role`, private keys and passwords finds only documentation and the Edge Function's *secret names*. |
| Script injection | No `dangerouslySetInnerHTML`, `innerHTML`, `eval`, `document.write` or `window.open` anywhere in `src/`. No external URLs are loaded by the app. |
| Content-Security-Policy | Injected at build time (`vite.config.ts`): scripts only from the app itself, no inline scripts (the theme bootstrap is the file `public/theme-init.js`), `object-src 'none'`, `base-uri 'self'`, `connect-src` limited to the app and the configured Supabase project. A test confirmed the browser blocks an injected inline script and the app produces no CSP violations in normal use. |
| Dependencies | `npm audit --omit=dev` (what ships to users): 0 vulnerabilities. `npm audit` including build tools reports moderate advisories in `glob`/`minimatch` inside `workbox-build` (a build-time tool; it never runs in the browser). |
| Imported backup files | Parsed and validated before anything is applied: size cap, strict types and ranges, unknown fields dropped, no prototype pollution (`src/lib/backup.ts`, tested). |
| Corrupted local storage | The app still starts (tested). |
| Database access | Every table has Row Level Security limited to `user_id = auth.uid()`; the `anon` role has no table access. `last_sent_on` on `push_subscriptions` cannot be written from the browser. |
| Reminder Edge Function | Rejects any call without the `x-cron-secret` header; the service-role key stays on the server; expired push subscriptions are deleted. |
| Account deletion | `delete_my_account()` (security definer, empty `search_path`, executable only by signed-in users) removes the auth user; every table cascades. |
| Notifications | Each push shows a notification (required by browsers), the tap target is always the app's own scope, payload text is length-limited. |

## Not verified (needs a real Supabase project)
Sign-up/sign-in, RLS behaviour with real sessions, the migrations, `delete_my_account`, push delivery and the cron schedule. Follow the verification list in `supabase/README.md`.

## Known gaps
- Password reset is not built (needs an email-link flow that works with the app's hash routing).
- No rate limiting beyond Supabase's defaults on sign-in attempts.
- The Discover articles are general information and have not been reviewed by a qualified professional.
- Service workers and push on iPhone only work for the installed Home Screen app (iOS 16.4+).
