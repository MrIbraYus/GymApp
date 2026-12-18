// Supabase Edge Function: sends workout-reminder Web Push messages. Called every 15 minutes by pg_cron (see supabase/README.md).
// Secrets required: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: or https: contact), CRON_SECRET.
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are provided to Edge Functions automatically and never leave the server.
import { createClient } from 'npm:@supabase/supabase-js@2'
import webpush from 'npm:web-push@3.6.7'
import { isDue, messageFor } from '../_shared/due.ts'

const need = (k: string) => { const v = Deno.env.get(k); if (!v) throw new Error(`Missing secret ${k}`); return v }

Deno.serve(async (req) => {
  if (req.headers.get('x-cron-secret') !== need('CRON_SECRET')) return new Response('Forbidden', { status: 403 })
  webpush.setVapidDetails(need('VAPID_SUBJECT'), need('VAPID_PUBLIC_KEY'), need('VAPID_PRIVATE_KEY'))
  const db = createClient(need('SUPABASE_URL'), need('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })
  const now = new Date()

  const { data: subs, error } = await db.from('push_subscriptions').select('*').eq('enabled', true).limit(5000)
  if (error) return new Response(error.message, { status: 500 })

  // Recent saved workouts, so nobody is reminded after they already trained today (36 h covers every time zone).
  const since = new Date(now.getTime() - 36 * 3600_000).toISOString()
  const { data: recent } = await db.from('user_sessions').select('user_id, started_at').gte('started_at', since).limit(20000)
  const byUser = new Map<string, string[]>()
  for (const r of recent ?? []) byUser.set(r.user_id, [...(byUser.get(r.user_id) ?? []), r.started_at])

  let sent = 0; let removed = 0; let failed = 0
  for (const s of subs ?? []) {
    const { due, localDay } = isDue({ now, timeZone: s.timezone, time: s.reminder_time, days: s.workout_days, lastSentOn: s.last_sent_on, sessionStarts: byUser.get(s.user_id) ?? [] })
    if (!due) continue
    const m = messageFor(localDay)
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ ...m, url: './#/' }), { TTL: 2 * 3600, urgency: 'low' })
      await db.from('push_subscriptions').update({ last_sent_on: localDay }).eq('user_id', s.user_id).eq('endpoint', s.endpoint); sent++
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode
      if (code === 404 || code === 410) { await db.from('push_subscriptions').delete().eq('user_id', s.user_id).eq('endpoint', s.endpoint); removed++ } // subscription expired or was revoked
      else failed++
    }
  }
  return Response.json({ checked: subs?.length ?? 0, sent, removed, failed })
})
