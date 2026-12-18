import type { Routine } from './exercises'
import type { WeekPlan } from './planner'

/** Pure merge rules for syncing local data with the cloud copy. Last write wins; deletions are tombstones. */
export interface RoutineSet { routines: Routine[]; tombstones: Record<string, string> }
const t = (s?: string) => (s ? Date.parse(s) || 0 : 0)

export function mergeRoutineSets(a: RoutineSet, b: RoutineSet): RoutineSet {
  const tombstones: Record<string, string> = {}
  for (const src of [a.tombstones, b.tombstones]) for (const [id, at] of Object.entries(src)) if (t(at) >= t(tombstones[id])) tombstones[id] = at
  const best = new Map<string, Routine>()
  for (const r of [...a.routines, ...b.routines]) { const cur = best.get(r.id); if (!cur || t(r.updatedAt) > t(cur.updatedAt)) best.set(r.id, r) }
  // a routine survives only if it was edited after it was deleted
  const routines = [...best.values()].filter((r) => !(r.id in tombstones) || t(r.updatedAt) > t(tombstones[r.id]))
    .sort((x, y) => t(y.updatedAt) - t(x.updatedAt))
  for (const r of routines) delete tombstones[r.id]
  return { routines, tombstones }
}

export function mergeLww<T extends { updatedAt: string }>(local: T, remote: T | null): T {
  return remote && t(remote.updatedAt) > t(local.updatedAt) ? remote : local
}

export function mergeSessions<S extends { id: string; startedAt: string }>(a: S[], b: S[]): S[] {
  const m = new Map<string, S>(); for (const s of [...b, ...a]) m.set(s.id, s)
  return [...m.values()].sort((x, y) => t(y.startedAt) - t(x.startedAt))
}

/** Plan entries pointing at deleted routines are dropped so they can't linger after a merge. */
export function cleanPlan(plan: WeekPlan, validIds: Set<string>, builtInIds: Set<string>): WeekPlan {
  const out: WeekPlan = {}
  for (const [d, ids] of Object.entries(plan)) { const k = ids.filter((i) => builtInIds.has(i) || validIds.has(i)); if (k.length) out[Number(d)] = k }
  return out
}
