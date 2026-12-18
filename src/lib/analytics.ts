import type { Exercise } from './exercises'
import { weekStart } from './planner'
import { dayKey } from './progress'

/** Pure analytics over saved workouts. Date ranges are local-time, half-open [from, to). */
export interface ASession { id: string; routineName?: string; startedAt: string; durationSec: number; sets: { exerciseId: string; reps?: number; seconds?: number }[] }
const real = (s: ASession[]) => s.filter((x) => x.sets.length > 0)
const addDays = (d: Date, n: number) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x }
const inRange = (s: ASession, from: Date, to: Date) => { const t = new Date(s.startedAt); return t >= from && t < to }

export interface RangeSummary { workouts: number; minutes: number; sets: number; reps: number; activeDays: number }
export function summarizeRange(sessions: ASession[], from: Date, to: Date): RangeSummary {
  const r = real(sessions).filter((s) => inRange(s, from, to))
  return {
    workouts: r.length, minutes: Math.round(r.reduce((n, s) => n + s.durationSec, 0) / 60), sets: r.reduce((n, s) => n + s.sets.length, 0),
    reps: r.reduce((n, s) => n + s.sets.reduce((m, x) => m + (x.reps ?? 0), 0), 0), activeDays: new Set(r.map((s) => dayKey(new Date(s.startedAt)))).size,
  }
}

/** The last `n` Monday-start weeks, oldest first, ending with the week containing `today`. */
export function weeklyBuckets(sessions: ASession[], today: Date, n: number) {
  const cur = weekStart(today)
  return Array.from({ length: n }, (_, i) => { const from = addDays(cur, -7 * (n - 1 - i)); return { from, ...summarizeRange(sessions, from, addDays(from, 7)) } })
}

/** Report period: a week (Mon–Sun) or calendar month, `offset` periods back from the current one. */
export function periodRange(kind: 'week' | 'month', today: Date, offset: number) {
  if (kind === 'week') { const from = addDays(weekStart(today), -7 * offset); return { from, to: addDays(from, 7) } }
  const from = new Date(today.getFullYear(), today.getMonth() - offset, 1); return { from, to: new Date(from.getFullYear(), from.getMonth() + 1, 1) }
}

export function categoryBreakdown(sessions: ASession[], exercises: Exercise[], from: Date, to: Date) {
  const cat = new Map(exercises.map((e) => [e.id, e.category])); const out = new Map<string, number>()
  for (const s of real(sessions).filter((x) => inRange(x, from, to))) for (const set of s.sets) { const c = cat.get(set.exerciseId); if (c) out.set(c, (out.get(c) ?? 0) + 1) }
  const total = [...out.values()].reduce((a, b) => a + b, 0)
  return [...out.entries()].map(([category, sets]) => ({ category, sets, share: total ? sets / total : 0 })).sort((a, b) => b.sets - a.sets)
}

export function topExercises(sessions: ASession[], exercises: Exercise[], from: Date, to: Date, limit = 3) {
  const name = new Map(exercises.map((e) => [e.id, e.name])); const c = new Map<string, number>()
  for (const s of real(sessions).filter((x) => inRange(x, from, to))) for (const set of s.sets) c.set(set.exerciseId, (c.get(set.exerciseId) ?? 0) + 1)
  return [...c.entries()].filter(([id]) => name.has(id)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([id, sets]) => ({ id, name: name.get(id)!, sets }))
}

/** Personal bests: most reps in one set (rep exercises) and longest hold in one set (timed exercises). */
export function personalBests(sessions: ASession[], exercises: Exercise[]) {
  const out: { id: string; name: string; kind: 'reps' | 'seconds'; value: number; at: string }[] = []
  for (const e of exercises) {
    let best: { v: number; at: string } | null = null
    for (const s of real(sessions)) for (const set of s.sets) {
      if (set.exerciseId !== e.id) continue
      const v = e.type === 'time' ? set.seconds : set.reps
      if (v && (!best || v > best.v)) best = { v, at: s.startedAt }
    }
    if (best) out.push({ id: e.id, name: e.name, kind: e.type === 'time' ? 'seconds' : 'reps', value: best.v, at: best.at })
  }
  return out.sort((a, b) => a.name.localeCompare(b.name))
}

export function reportText(label: string, s: RangeSummary, top: { name: string }[]) {
  if (s.workouts === 0) return `FitR – ${label}: a rest period. Ready when you are.`
  return [`FitR – ${label}`, `${s.workouts} ${s.workouts === 1 ? 'workout' : 'workouts'} · ${s.minutes} min · ${s.sets} sets · ${s.activeDays} active ${s.activeDays === 1 ? 'day' : 'days'}`,
    ...(top.length ? [`Most done: ${top.map((t) => t.name).join(', ')}`] : [])].join('\n')
}

/** Goal progress for a week. A goal of 0/undefined means "not set". */
export function goalProgress(value: number, target: number | null) {
  if (!target) return null
  return { value, target, done: value >= target, fraction: Math.min(1, value / target) }
}
