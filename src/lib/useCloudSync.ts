import { useEffect } from 'react'
import { useCatalogue } from './exercises'
import { getSupabase } from './supabase'
import { supabaseRemote } from './supabaseRemote'
import { syncOnce, type LocalData } from './sync'
import { useCloud } from '../store/cloud'
import { useHistory } from '../store/history'
import { usePlans } from '../store/plans'

let applying = false; let running = false; let again = false
const local = (): LocalData => {
  const p = usePlans.getState(); const h = useHistory.getState()
  return { routines: p.custom, tombstones: p.tombstones, sessions: h.sessions, plan: p.plan, planUpdatedAt: p.planUpdatedAt, favourites: h.favourites, favouritesUpdatedAt: h.favouritesUpdatedAt }
}

/** Run one sync now (coalesces overlapping requests). Returns when finished. */
export async function runSync(builtInIds: Set<string>) {
  const supabase = await getSupabase(); if (!supabase) return
  if (running) { again = true; return }
  running = true; const { setSync } = useCloud.getState(); setSync({ sync: 'syncing', error: null })
  try {
    await syncOnce(supabaseRemote(supabase), local, (d) => {
      applying = true
      try {
        usePlans.getState().applySynced({ custom: d.routines, plan: d.plan, planUpdatedAt: d.planUpdatedAt, tombstones: d.tombstones })
        useHistory.getState().applySynced({ sessions: d.sessions, favourites: d.favourites, favouritesUpdatedAt: d.favouritesUpdatedAt })
      } finally { applying = false }
    }, builtInIds)
    setSync({ sync: 'idle', lastSyncedAt: new Date().toISOString() })
  } catch (e) {
    setSync({ sync: 'error', error: navigator.onLine ? (e instanceof Error ? e.message : 'Sync failed') : 'You are offline. Changes are saved on this device and will sync when you are back online.' })
  } finally { running = false; if (again) { again = false; void runSync(builtInIds) } }
}

/** Mount once: signs in from a stored session, syncs on sign-in, on reconnect, and shortly after local changes. */
export function useCloudSync() {
  const userId = useCloud((s) => s.userId); const cat = useCatalogue()
  useEffect(() => { useCloud.getState().init() }, [])
  useEffect(() => {
    if (!userId || cat.status !== 'ready') return
    const ids = new Set(cat.routines.map((r) => r.id)); let timer: ReturnType<typeof setTimeout> | undefined
    const soon = () => { if (applying) return; clearTimeout(timer); timer = setTimeout(() => void runSync(ids), 4000) }
    void runSync(ids)
    const u1 = usePlans.subscribe(soon); const u2 = useHistory.subscribe(soon); const online = () => void runSync(ids)
    window.addEventListener('online', online)
    return () => { clearTimeout(timer); u1(); u2(); window.removeEventListener('online', online) }
  }, [userId, cat.status, cat.routines])
}
