import { create } from 'zustand'
import { cloudEnabled, supabase } from '../lib/supabase'

interface CloudState {
  ready: boolean; userId: string | null; email: string | null
  sync: 'idle' | 'syncing' | 'error'; lastSyncedAt: string | null; error: string | null
  setSync: (s: Partial<Pick<CloudState, 'sync' | 'lastSyncedAt' | 'error'>>) => void
  init: () => void
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

let started = false
export const useCloud = create<CloudState>((set) => ({
  ready: !cloudEnabled, userId: null, email: null, sync: 'idle', lastSyncedAt: null, error: null,
  setSync: (s) => set(s),
  init: () => {
    if (!supabase || started) return; started = true
    const apply = (u: { id: string; email?: string } | null | undefined) => set({ ready: true, userId: u?.id ?? null, email: u?.email ?? null })
    supabase.auth.getSession().then(({ data }) => apply(data.session?.user)).catch(() => set({ ready: true }))
    supabase.auth.onAuthStateChange((_e, session) => apply(session?.user))
  },
  signIn: async (email, password) => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { error } = await supabase.auth.signInWithPassword({ email, password }); return error ? error.message : null
  },
  signUp: async (email, password) => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return error.message
    return data.session ? null : 'CONFIRM' // email confirmation is required by the project: tell the user to check their inbox
  },
  signOut: async () => { await supabase?.auth.signOut(); set({ userId: null, email: null, sync: 'idle', error: null }) },
}))
