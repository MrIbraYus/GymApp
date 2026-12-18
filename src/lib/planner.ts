import type { Exercise, Routine, RoutineItem } from './exercises'

/** Weekday indexes follow Date#getDay and Profile.workoutDays: 0 = Sunday … 6 = Saturday. */
export type WeekPlan = Record<number, string[]>
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const WEEKDAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
/** Display order of a week: Monday first. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]
export const MAX_PER_DAY = 3
export const MAX_ITEMS = 20

export const estimateMinutes = (items: RoutineItem[]) =>
  Math.max(1, Math.round(items.reduce((n, i) => n + i.sets * ((i.seconds ?? (i.reps ?? 10) * 4) + i.rest), 0) / 60))

export const mergeRoutines = (builtIn: Routine[], custom: Routine[]) => [...builtIn, ...custom]
export const isCustomId = (id: string) => id.startsWith('my-')
export const newRoutineId = () => `my-${crypto.randomUUID().slice(0, 8)}`

/** Sensible starting values for an exercise added to a routine. */
export const itemFor = (e: Exercise): RoutineItem => ({
  exerciseId: e.id, sets: e.defaultSets, rest: e.restSeconds,
  ...(e.type === 'time' ? { seconds: e.defaultSeconds ?? 30 } : { reps: e.defaultReps ?? 10 }),
})

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n)))
export const clampItem = (i: RoutineItem): RoutineItem => ({
  ...i, sets: clamp(i.sets, 1, 10), rest: clamp(i.rest, 0, 300),
  ...(i.seconds !== undefined ? { seconds: clamp(i.seconds, 5, 600) } : { reps: clamp(i.reps ?? 10, 1, 100) }),
})

export function validateRoutine(name: string, items: RoutineItem[], known: Set<string>): string | null {
  if (!name.trim()) return 'Give your routine a name.'
  if (name.trim().length > 40) return 'Keep the name under 40 characters.'
  if (items.length === 0) return 'Add at least one exercise.'
  if (items.length > MAX_ITEMS) return `A routine can have up to ${MAX_ITEMS} exercises.`
  if (items.some((i) => !known.has(i.exerciseId))) return 'One of the exercises is no longer available.'
  return null
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list
  const next = list.slice(); const [x] = next.splice(from, 1); next.splice(to, 0, x); return next
}

/** Level of a custom routine = hardest exercise in it. */
export function levelOf(items: RoutineItem[], ex: Exercise[]): Routine['level'] {
  const rank = { beginner: 0, intermediate: 1, advanced: 2 } as const
  const names = ['beginner', 'intermediate', 'advanced'] as const
  return names[Math.max(0, ...items.map((i) => rank[ex.find((e) => e.id === i.exerciseId)?.difficulty ?? 'beginner']))]
}

export function addToDay(plan: WeekPlan, day: number, routineId: string): WeekPlan {
  const cur = plan[day] ?? []
  if (cur.length >= MAX_PER_DAY || cur.includes(routineId)) return plan
  return { ...plan, [day]: [...cur, routineId] }
}
export function removeFromDay(plan: WeekPlan, day: number, routineId: string): WeekPlan {
  const next = (plan[day] ?? []).filter((r) => r !== routineId)
  const { [day]: _drop, ...rest } = plan; void _drop
  return next.length ? { ...rest, [day]: next } : rest
}
/** Drop references to routines that no longer exist (e.g. a deleted custom routine). */
export function prunePlan(plan: WeekPlan, valid: Set<string>): WeekPlan {
  const out: WeekPlan = {}
  for (const [d, ids] of Object.entries(plan)) { const k = ids.filter((i) => valid.has(i)); if (k.length) out[Number(d)] = k }
  return out
}
export const plannedDays = (plan: WeekPlan) => Object.keys(plan).map(Number).filter((d) => plan[d]?.length)

/** Monday 00:00 (local) of the week containing d. */
export function weekStart(d: Date): Date {
  const s = new Date(d.getFullYear(), d.getMonth(), d.getDate()); s.setDate(s.getDate() - ((s.getDay() + 6) % 7)); return s
}
export const dateForWeekday = (start: Date, weekday: number) => {
  const d = new Date(start); d.setDate(d.getDate() + ((weekday + 6) % 7)); return d
}
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

/** Which planned routines for `date` have a saved session that day? Each saved session ticks off one planned entry. */
export function dayStatus(plan: WeekPlan, date: Date, sessions: { routineId: string; startedAt: string }[]) {
  const planned = plan[date.getDay()] ?? []
  const pool = sessions.filter((s) => sameDay(new Date(s.startedAt), date)).map((s) => s.routineId)
  return planned.map((id) => { const i = pool.indexOf(id); if (i >= 0) pool.splice(i, 1); return { routineId: id, done: i >= 0 } })
}
export function weekSummary(plan: WeekPlan, start: Date, sessions: { routineId: string; startedAt: string }[]) {
  let planned = 0, done = 0
  for (const w of WEEK_ORDER) { const st = dayStatus(plan, dateForWeekday(start, w), sessions); planned += st.length; done += st.filter((x) => x.done).length }
  return { planned, done }
}
