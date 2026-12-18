import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SetLog } from '../lib/workoutSession'

export interface SessionRecord { id: string; routineId: string; routineName: string; startedAt: string; durationSec: number; sets: SetLog[]; notes: string }
interface HistoryState {
  sessions: SessionRecord[]; favourites: string[]
  /** ISO time favourites last changed (sync: last write wins) */
  favouritesUpdatedAt: string
  addSession: (s: SessionRecord) => void
  toggleFavourite: (id: string) => void
  applySynced: (d: { sessions: SessionRecord[]; favourites: string[]; favouritesUpdatedAt: string }) => void
}
export const useHistory = create<HistoryState>()(persist((set) => ({
  sessions: [], favourites: [], favouritesUpdatedAt: '',
  // idempotent by id: a workout can only be saved once
  addSession: (s) => set((st) => (st.sessions.some((x) => x.id === s.id) ? st : { sessions: [s, ...st.sessions] })),
  toggleFavourite: (id) => set((st) => ({ favourites: st.favourites.includes(id) ? st.favourites.filter((x) => x !== id) : [...st.favourites, id], favouritesUpdatedAt: new Date().toISOString() })),
  applySynced: (d) => set(d),
}), {
  name: 'fitr-history', version: 2,
  migrate: (old, v) => (v < 2 ? { ...(old as object), favouritesUpdatedAt: '' } : old) as HistoryState,
}))
