import type { Routine } from './exercises'
import type { WeekPlan } from './planner'
import { cleanPlan, mergeLww, mergeRoutineSets, mergeSessions } from './syncMerge'
import type { SessionRecord } from '../store/history'

export interface CloudData {
  routines: Routine[]; tombstones: Record<string, string>; sessions: SessionRecord[]
  plan: { plan: WeekPlan; updatedAt: string } | null; favourites: { ids: string[]; updatedAt: string } | null
}
export interface Remote { pull(): Promise<CloudData>; push(d: CloudData, changed: { sessionIds: string[] }): Promise<void> }
export interface LocalData {
  routines: Routine[]; tombstones: Record<string, string>; sessions: SessionRecord[]
  plan: WeekPlan; planUpdatedAt: string; favourites: string[]; favouritesUpdatedAt: string
}

/** Pull → merge → return what to apply locally. Push is done by `syncOnce`. Pure, so it is unit-tested with a fake remote. */
export function mergeAll(local: LocalData, remote: CloudData, builtInIds: Set<string>): LocalData {
  const rs = mergeRoutineSets({ routines: local.routines, tombstones: local.tombstones }, { routines: remote.routines, tombstones: remote.tombstones })
  const p = mergeLww({ updatedAt: local.planUpdatedAt, plan: local.plan }, remote.plan)
  const f = mergeLww({ updatedAt: local.favouritesUpdatedAt, ids: local.favourites }, remote.favourites)
  return {
    routines: rs.routines, tombstones: rs.tombstones,
    sessions: mergeSessions(local.sessions, remote.sessions),
    plan: cleanPlan(p.plan, new Set(rs.routines.map((r) => r.id)), builtInIds), planUpdatedAt: p.updatedAt,
    favourites: f.ids, favouritesUpdatedAt: f.updatedAt,
  }
}

export async function syncOnce(remote: Remote, local: () => LocalData, apply: (d: LocalData) => void, builtInIds: Set<string>) {
  const cloud = await remote.pull()
  const merged = mergeAll(local(), cloud, builtInIds)
  apply(merged)
  const known = new Set(cloud.sessions.map((s) => s.id))
  await remote.push({
    routines: merged.routines, tombstones: merged.tombstones, sessions: merged.sessions,
    plan: { plan: merged.plan, updatedAt: merged.planUpdatedAt }, favourites: { ids: merged.favourites, updatedAt: merged.favouritesUpdatedAt },
  }, { sessionIds: merged.sessions.filter((s) => !known.has(s.id)).map((s) => s.id) })
  return merged
}
