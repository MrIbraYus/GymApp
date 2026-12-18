import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Routine } from '../lib/exercises'
import { addToDay, removeFromDay, type WeekPlan } from '../lib/planner'

interface PlansState {
  custom: Routine[]; plan: WeekPlan
  /** ISO time the plan was last changed (sync: last write wins) */
  planUpdatedAt: string
  /** deleted routine id -> ISO deletion time, so deletions propagate across devices */
  tombstones: Record<string, string>
  saveRoutine: (r: Routine) => void
  deleteRoutine: (id: string) => void
  assign: (day: number, routineId: string) => void
  unassign: (day: number, routineId: string) => void
  clearPlan: () => void
  /** Replace synced data wholesale (used by the sync engine only). */
  applySynced: (d: { custom: Routine[]; plan: WeekPlan; planUpdatedAt: string; tombstones: Record<string, string> }) => void
}

function removeEverywhere(plan: WeekPlan, id: string): WeekPlan {
  let p = plan
  for (const d of Object.keys(plan).map(Number)) p = removeFromDay(p, d, id)
  return p
}
const now = () => new Date().toISOString()

/** User-created routines and the weekly plan. Local-first; mirrored to Supabase when signed in. */
export const usePlans = create<PlansState>()(persist((set) => ({
  custom: [], plan: {}, planUpdatedAt: '', tombstones: {},
  saveRoutine: (r) => set((s) => {
    const rec = { ...r, updatedAt: now() }; const { [r.id]: _t, ...tombstones } = s.tombstones; void _t
    return { tombstones, custom: s.custom.some((x) => x.id === r.id) ? s.custom.map((x) => (x.id === r.id ? rec : x)) : [rec, ...s.custom] }
  }),
  deleteRoutine: (id) => set((s) => ({ custom: s.custom.filter((x) => x.id !== id), plan: removeEverywhere(s.plan, id), planUpdatedAt: now(), tombstones: { ...s.tombstones, [id]: now() } })),
  assign: (day, id) => set((s) => ({ plan: addToDay(s.plan, day, id), planUpdatedAt: now() })),
  unassign: (day, id) => set((s) => ({ plan: removeFromDay(s.plan, day, id), planUpdatedAt: now() })),
  clearPlan: () => set({ plan: {}, planUpdatedAt: now() }),
  applySynced: (d) => set(d),
}), {
  name: 'fitr-plans', version: 2,
  migrate: (old, v) => (v < 2 ? { ...(old as object), planUpdatedAt: '', tombstones: {} } : old) as PlansState,
}))
