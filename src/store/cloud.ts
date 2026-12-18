import { create } from 'zustand'
import { cloudEnabled, getSupabase } from '../lib/supabase'
import { disablePush } from '../lib/push'

interface CloudState {
  ready: boolean; userId: string | null; email: string | null
  sync: 'idle' | 'syncing' | 'error'; lastSyncedAt: string | null; error: string | null
  setSync: (s: Partial<Pick<CloudState, 'sync' | 'lastSyncedAt' | 'error'>>) => void
  init: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
  /** Deletes the cloud account and all cloud data (data on this device is kept). Returns an error message or null. */
  deleteAccount: () => Promise<string | null>
}

let started = false
export const useCloud = create<CloudState>((set) => ({
  ready: !cloudEnabled, userId: null, email: null, sync: 'idle', lastSyncedAt: null, error: null,
  setSync: (s) => set(s),
  init: () => {
    if (!cloudEnabled || started) return; started = true
    const apply = (u: { id: string; email?: string } | null | undefined) => set({ ready: true, userId: u?.id ?? null, email: u?.email ?? null })
    void getSupabase().then(async (sb) => {
      if (!sb) return
      sb.auth.onAuthStateChange((_e, session) => apply(session?.user))
      const { data } = await sb.auth.getSession(); apply(data.session?.user)
    }).catch(() => set({ ready: true }))
  },
  signIn: async (email, password) => {
    const supabase = await getSupabase(); if (!supabase) return 'Cloud sync is not configured.'
    const { error } = await supabase.auth.signInWithPassword({ email, password }); return error ? error.message : null
  },
  signUp: async (email, password) => {
    const supabase = await getSupabase(); if (!supabase) return 'Cloud sync is not configured.'
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return error.message
    return data.session ? null : 'CONFIRM' // email confirmation is required by the project: tell the user to check their inbox
  },
  deleteAccount: async () => {
    const supabase = await getSupabase(); if (!supabase) return 'Cloud sync is not configured.'
    await disablePush().catch(() => {})
    const { error } = await supabase.rpc('delete_my_account'); if (error) return error.message
    await supabase.auth.signOut().catch(() => {}); set({ userId: null, email: null, sync: 'idle', error: null, lastSyncedAt: null }); return null
  },
  signOut: async () => { await disablePush().catch(() => {}); await (await getSupabase())?.auth.signOut(); set({ userId: null, email: null, sync: 'idle', error: null }) },
}))
