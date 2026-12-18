import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { SetLog } from '../lib/workoutSession'

export interface SessionRecord { id: string; routineId: string; routineName: string; startedAt: string; durationSec: number; sets: SetLog[]; notes: string }
interface HistoryState {
  sessions: SessionRecord[]; favourites: string[]
  addSession: (s: SessionRecord) => void
  toggleFavourite: (id: string) => void
}
export const useHistory = create<HistoryState>()(persist((set) => ({
  sessions: [], favourites: [],
  // idempotent by id: a workout can only be saved once
  addSession: (s) => set((st) => (st.sessions.some((x) => x.id === s.id) ? st : { sessions: [s, ...st.sessions] })),
  toggleFavourite: (id) => set((st) => ({ favourites: st.favourites.includes(id) ? st.favourites.filter((x) => x !== id) : [...st.favourites, id] })),
}), { name: 'fitr-history', version: 1 }))
