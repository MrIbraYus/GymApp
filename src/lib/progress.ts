import { dateForWeekday, weekStart } from './planner'

/** Everything here is derived from saved workouts, so it syncs for free and can never drift from the history. */
export interface Sess { id: string; routineId: string; startedAt: string; durationSec: number; sets: { exerciseId: string }[] }

const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (d: Date, n: number) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x }
const real = (s: Sess[]) => s.filter((x) => x.sets.length > 0)
export const activeDayKeys = (s: Sess[]) => new Set(real(s).map((x) => dayKey(new Date(x.startedAt))))

/** Consecutive active days. A streak stays alive through today until the day is over (no "you lost it" pressure). */
export function dayStreaks(sessions: Sess[], today: Date) {
  const days = activeDayKeys(sessions)
  const todayDone = days.has(dayKey(today))
  let cur = 0; let d = todayDone ? today : addDays(today, -1)
  while (days.has(dayKey(d))) { cur++; d = addDays(d, -1) }
  const sorted = [...days].sort(); let best = 0; let run = 0; let prev: Date | null = null
  for (const k of sorted) {
    const [y, m, dd] = k.split('-').map(Number); const dt = new Date(y, m - 1, dd)
    run = prev && dayKey(addDays(prev, 1)) === k ? run + 1 : 1; best = Math.max(best, run); prev = dt
  }
  return { current: cur, best, todayDone }
}

/** Consecutive weeks (Mon–Sun) with at least `target` workout days. The current week is "in progress" until it counts. */
export function weekStreak(sessions: Sess[], today: Date, target: number) {
  const days = activeDayKeys(sessions); const need = Math.max(1, Math.min(7, target))
  const count = (start: Date) => { let n = 0; for (let i = 0; i < 7; i++) if (days.has(dayKey(addDays(start, i)))) n++; return n }
  const thisWeek = weekStart(today); const thisCount = count(thisWeek)
  let w = thisCount >= need ? thisWeek : addDays(thisWeek, -7); let streak = 0
  while (count(w) >= need) { streak++; w = addDays(w, -7) }
  return { streak, thisWeek: thisCount, target: need }
}

// ---- XP & levels
export const MAX_XP_SESSIONS_PER_DAY = 3
export const xpForSession = (s: Sess) => (s.sets.length === 0 ? 0 : 20 + 2 * Math.min(s.sets.length, 30) + Math.min(Math.floor(s.durationSec / 60), 45))
/** XP is capped per session and to 3 sessions a day, so it rewards consistency, not marathon or spam sessions. */
export function totalXp(sessions: Sess[]) {
  const perDay = new Map<string, number>(); let xp = 0
  for (const s of [...real(sessions)].sort((a, b) => a.startedAt.localeCompare(b.startedAt))) {
    const k = dayKey(new Date(s.startedAt)); const n = perDay.get(k) ?? 0
    if (n < MAX_XP_SESSIONS_PER_DAY) { xp += xpForSession(s); perDay.set(k, n + 1) }
  }
  return xp
}
export const levelStartXp = (level: number) => 60 * (level - 1) ** 2
export function levelInfo(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 60)) + 1; const from = levelStartXp(level); const to = levelStartXp(level + 1)
  return { level, xp, from, to, into: xp - from, span: to - from, fraction: (xp - from) / (to - from) }
}

// ---- stats & achievements
export function statsOf(sessions: Sess[], today: Date, weeklyTarget = 2) {
  const r = real(sessions); const ds = dayStreaks(sessions, today)
  return {
    workouts: r.length, minutes: Math.round(r.reduce((n, s) => n + s.durationSec, 0) / 60), activeDays: activeDayKeys(sessions).size,
    routines: new Set(r.map((s) => s.routineId)).size, exercises: new Set(r.flatMap((s) => s.sets.map((x) => x.exerciseId))).size,
    bestStreak: ds.best, weeks: weekStreak(sessions, today, weeklyTarget).streak,
  }
}
export type Stats = ReturnType<typeof statsOf>
export interface AchievementDef { id: string; name: string; description: string; icon: 'flame' | 'trophy' | 'bolt' | 'target' | 'run' | 'dumbbell' | 'calendar' | 'heart'; stat: keyof Stats; target: number }
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first-workout', name: 'First step', description: 'Save your first workout', icon: 'run', stat: 'workouts', target: 1 },
  { id: 'ten-workouts', name: 'Getting going', description: 'Save 10 workouts', icon: 'dumbbell', stat: 'workouts', target: 10 },
  { id: 'twentyfive-workouts', name: 'Regular', description: 'Save 25 workouts', icon: 'trophy', stat: 'workouts', target: 25 },
  { id: 'fifty-workouts', name: 'Committed', description: 'Save 50 workouts', icon: 'trophy', stat: 'workouts', target: 50 },
  { id: 'streak-3', name: 'Three in a row', description: 'Train 3 days in a row', icon: 'flame', stat: 'bestStreak', target: 3 },
  { id: 'streak-7', name: 'One week strong', description: 'Train 7 days in a row', icon: 'flame', stat: 'bestStreak', target: 7 },
  { id: 'week-2', name: 'Steady', description: 'Hit your weekly goal 2 weeks running', icon: 'calendar', stat: 'weeks', target: 2 },
  { id: 'week-4', name: 'A month of habit', description: 'Hit your weekly goal 4 weeks running', icon: 'calendar', stat: 'weeks', target: 4 },
  { id: 'hour', name: 'First hour', description: 'Train for 60 minutes in total', icon: 'bolt', stat: 'minutes', target: 60 },
  { id: 'ten-hours', name: 'Ten hours', description: 'Train for 10 hours in total', icon: 'bolt', stat: 'minutes', target: 600 },
  { id: 'variety-3', name: 'Mixing it up', description: 'Try 3 different workouts', icon: 'target', stat: 'routines', target: 3 },
  { id: 'explorer', name: 'Explorer', description: 'Do 10 different exercises', icon: 'heart', stat: 'exercises', target: 10 },
]
export const achievementStatus = (st: Stats) => ACHIEVEMENTS.map((a) => ({ ...a, value: st[a.stat], done: st[a.stat] >= a.target }))
export const newlyUnlocked = (before: Sess[], after: Sess[], today: Date, weeklyTarget = 2) => {
  const b = new Set(achievementStatus(statsOf(before, today, weeklyTarget)).filter((a) => a.done).map((a) => a.id))
  return achievementStatus(statsOf(after, today, weeklyTarget)).filter((a) => a.done && !b.has(a.id))
}

// ---- challenges (time-boxed, opt-in, no penalties)
export interface Challenge { id: string; name: string; description: string; days: number; metric: 'workouts' | 'minutes' | 'activeDays'; target: number }
export function challengeProgress(c: Challenge, startedAt: string, sessions: Sess[], now: Date) {
  const start = new Date(startedAt); const startDay = new Date(start.getFullYear(), start.getMonth(), start.getDate()); const end = addDays(startDay, c.days)
  const inWin = real(sessions).filter((s) => { const t = new Date(s.startedAt); return t >= startDay && t < end })
  const value = c.metric === 'workouts' ? inWin.length : c.metric === 'minutes' ? Math.round(inWin.reduce((n, s) => n + s.durationSec, 0) / 60) : new Set(inWin.map((s) => dayKey(new Date(s.startedAt)))).size
  const done = value >= c.target; const daysLeft = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86400000))
  return { value, target: c.target, done, ended: !done && now >= end, daysLeft, fraction: Math.min(1, value / c.target) }
}
export { dateForWeekday }
