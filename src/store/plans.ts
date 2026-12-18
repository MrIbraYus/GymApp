import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Routine } from '../lib/exercises'
import { addToDay, removeFromDay, type WeekPlan } from '../lib/planner'

interface PlansState {
  custom: Routine[]; plan: WeekPlan
  saveRoutine: (r: Routine) => void
  deleteRoutine: (id: string) => void
  assign: (day: number, routineId: string) => void
  unassign: (day: number, routineId: string) => void
  clearPlan: () => void
}

function removeEverywhere(plan: WeekPlan, id: string): WeekPlan {
  let p = plan
  for (const d of Object.keys(plan).map(Number)) p = removeFromDay(p, d, id)
  return p
}

/** User-created routines and the weekly plan. Local-first; mirrored to Supabase in the sync milestone. */
export const usePlans = create<PlansState>()(persist((set) => ({
  custom: [], plan: {},
  saveRoutine: (r) => set((s) => ({ custom: s.custom.some((x) => x.id === r.id) ? s.custom.map((x) => (x.id === r.id ? r : x)) : [r, ...s.custom] })),
  deleteRoutine: (id) => set((s) => ({ custom: s.custom.filter((x) => x.id !== id), plan: removeEverywhere(s.plan, id) })),
  assign: (day, id) => set((s) => ({ plan: addToDay(s.plan, day, id) })),
  unassign: (day, id) => set((s) => ({ plan: removeFromDay(s.plan, day, id) })),
  clearPlan: () => set({ plan: {} }),
}), { name: 'fitr-plans', version: 1 }))
