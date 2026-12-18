import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Optional weekly goals. null = not set. Kept on this device. */
interface GoalsState { weeklyWorkouts: number | null; weeklyMinutes: number | null; setGoals: (g: Partial<Pick<GoalsState, 'weeklyWorkouts' | 'weeklyMinutes'>>) => void }
export const useGoals = create<GoalsState>()(persist((set) => ({
  weeklyWorkouts: null, weeklyMinutes: null,
  setGoals: (g) => set((s) => ({
    weeklyWorkouts: g.weeklyWorkouts === undefined ? s.weeklyWorkouts : g.weeklyWorkouts === null ? null : Math.max(1, Math.min(14, Math.round(g.weeklyWorkouts))),
    weeklyMinutes: g.weeklyMinutes === undefined ? s.weeklyMinutes : g.weeklyMinutes === null ? null : Math.max(10, Math.min(1500, Math.round(g.weeklyMinutes))),
  })),
}), { name: 'fitr-goals', version: 1 }))
