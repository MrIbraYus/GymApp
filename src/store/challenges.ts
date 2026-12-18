import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Challenges the user chose to start: id -> ISO start time. Opt-in only; leaving has no penalty. */
interface State { joined: Record<string, string>; join: (id: string) => void; leave: (id: string) => void }
export const useChallenges = create<State>()(persist((set) => ({
  joined: {},
  join: (id) => set((s) => (s.joined[id] ? s : { joined: { ...s.joined, [id]: new Date().toISOString() } })),
  leave: (id) => set((s) => { const { [id]: _x, ...joined } = s.joined; void _x; return { joined } }),
}), { name: 'fitr-challenges', version: 1 }))
