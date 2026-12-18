import type { SupabaseClient } from '@supabase/supabase-js'
import type { CloudData, Remote } from './sync'

const fail = (e: { message: string } | null) => { if (e) throw new Error(e.message) }
const iso = (s?: string | null) => s ?? ''
const orNull = (s: string) => (s ? s : null)

/** Supabase implementation of the sync `Remote`. Row Level Security scopes every query to the signed-in user. */
export function supabaseRemote(c: SupabaseClient): Remote {
  return {
    async pull(): Promise<CloudData> {
      const [r, t, s, st] = await Promise.all([
        c.from('user_routines').select('data'), c.from('user_tombstones').select('routine_id, deleted_at'),
        c.from('user_sessions').select('data'), c.from('user_state').select('plan, plan_updated_at, favourites, favourites_updated_at').maybeSingle(),
      ])
      fail(r.error); fail(t.error); fail(s.error); fail(st.error)
      return {
        routines: (r.data ?? []).map((x) => x.data), sessions: (s.data ?? []).map((x) => x.data),
        tombstones: Object.fromEntries((t.data ?? []).map((x) => [x.routine_id, x.deleted_at])),
        plan: st.data ? { plan: st.data.plan, updatedAt: iso(st.data.plan_updated_at) } : null,
        favourites: st.data ? { ids: st.data.favourites, updatedAt: iso(st.data.favourites_updated_at) } : null,
      }
    },
    async push(d, { sessionIds }) {
      const ids = new Set(sessionIds)
      const ops = [
        d.routines.length ? c.from('user_routines').upsert(d.routines.map((x) => ({ id: x.id, data: x, updated_at: x.updatedAt ?? new Date(0).toISOString() }))) : null,
        Object.keys(d.tombstones).length ? c.from('user_tombstones').upsert(Object.entries(d.tombstones).map(([routine_id, deleted_at]) => ({ routine_id, deleted_at }))) : null,
        ids.size ? c.from('user_sessions').upsert(d.sessions.filter((x) => ids.has(x.id)).map((x) => ({ id: x.id, started_at: x.startedAt, data: x }))) : null,
        c.from('user_state').upsert({ plan: d.plan?.plan ?? {}, plan_updated_at: orNull(d.plan?.updatedAt ?? ''), favourites: d.favourites?.ids ?? [], favourites_updated_at: orNull(d.favourites?.updatedAt ?? '') }),
      ]
      for (const res of await Promise.all(ops.filter(Boolean))) fail(res!.error)
      const dead = Object.keys(d.tombstones)
      if (dead.length) fail((await c.from('user_routines').delete().in('id', dead)).error)
    },
  }
}
