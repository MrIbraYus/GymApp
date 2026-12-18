/** Pure workout-session state machine. The UI feeds it TICK events (seconds) and user actions. */
import type { RoutineItem } from './exercises'

export interface SetLog { exerciseId: string; set: number; reps?: number; seconds?: number }
export interface Session {
  items: RoutineItem[]
  index: number            // current exercise
  set: number              // current set (1-based)
  phase: 'work' | 'rest' | 'summary'
  paused: boolean
  restLeft: number
  workLeft: number         // for timed exercises
  elapsed: number          // seconds, excludes paused time
  log: SetLog[]
  skipped: string[]
}
export type Action =
  | { t: 'TICK'; dt: number } | { t: 'COMPLETE_SET'; reps?: number } | { t: 'SKIP_EXERCISE' } | { t: 'GOTO'; index: number }
  | { t: 'SKIP_REST' } | { t: 'ADD_REST'; sec: number } | { t: 'PAUSE' } | { t: 'RESUME' } | { t: 'RESTART_EXERCISE' } | { t: 'END' }

const work = (it: RoutineItem) => it.seconds ?? 0
export function initSession(items: RoutineItem[]): Session {
  return { items, index: 0, set: 1, phase: 'work', paused: false, restLeft: 0, workLeft: work(items[0]), elapsed: 0, log: [], skipped: [] }
}
const enter = (s: Session, index: number, set = 1): Session =>
  index >= s.items.length ? { ...s, phase: 'summary', paused: false }
    : { ...s, index, set, phase: 'work', restLeft: 0, workLeft: work(s.items[index]) }

function afterRestOrSkip(s: Session): Session {
  const it = s.items[s.index]
  return s.set < it.sets ? enter(s, s.index, s.set + 1) : enter(s, s.index + 1)
}

export function reduce(s: Session, a: Action): Session {
  if (s.phase === 'summary') return s
  switch (a.t) {
    case 'TICK': {
      if (s.paused) return s
      const n = { ...s, elapsed: s.elapsed + a.dt }
      if (s.phase === 'rest') {
        const left = s.restLeft - a.dt
        return left <= 0 ? afterRestOrSkip({ ...n, restLeft: 0 }) : { ...n, restLeft: left }
      }
      if (work(s.items[s.index]) > 0) {
        const left = s.workLeft - a.dt
        return left <= 0 ? reduce({ ...n, workLeft: 0 }, { t: 'COMPLETE_SET' }) : { ...n, workLeft: left }
      }
      return n
    }
    case 'COMPLETE_SET': {
      if (s.phase !== 'work') return s
      const it = s.items[s.index]
      const entry: SetLog = { exerciseId: it.exerciseId, set: s.set, ...(it.reps ? { reps: a.reps ?? it.reps } : { seconds: it.seconds! - Math.max(0, Math.round(s.workLeft)) }) }
      // never double-log the same exercise/set
      const log = s.log.some((l) => l.exerciseId === entry.exerciseId && l.set === entry.set) ? s.log : [...s.log, entry]
      const last = s.index === s.items.length - 1 && s.set >= it.sets
      if (last) return { ...s, log, phase: 'summary', paused: false }
      return { ...s, log, phase: 'rest', restLeft: Math.max(it.rest, 0) || 1 }
    }
    case 'SKIP_EXERCISE': return enter({ ...s, skipped: [...s.skipped, s.items[s.index].exerciseId] }, s.index + 1)
    case 'GOTO': return a.index < 0 || a.index >= s.items.length ? s : enter(s, a.index)
    case 'SKIP_REST': return s.phase === 'rest' ? afterRestOrSkip(s) : s
    case 'ADD_REST': return s.phase === 'rest' ? { ...s, restLeft: s.restLeft + a.sec } : s
    case 'PAUSE': return { ...s, paused: true }
    case 'RESUME': return { ...s, paused: false }
    case 'RESTART_EXERCISE': return { ...enter(s, s.index), log: s.log.filter((l) => l.exerciseId !== s.items[s.index].exerciseId) }
    case 'END': return { ...s, phase: 'summary', paused: false }
  }
}

/** 0..1 across all planned sets */
export function progress(s: Session) {
  const total = s.items.reduce((n, i) => n + i.sets, 0)
  return total ? Math.min(1, s.log.length / total) : 0
}
export function summarize(s: Session) {
  const ids = new Set(s.log.map((l) => l.exerciseId))
  return { durationSec: Math.round(s.elapsed), exercises: ids.size, sets: s.log.length, reps: s.log.reduce((n, l) => n + (l.reps ?? 0), 0) }
}
