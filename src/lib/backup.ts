import type { Routine, RoutineItem } from './exercises'
import type { SessionRecord } from '../store/history'
import type { Profile } from '../store/settings'
import type { WeekPlan } from './planner'

/** Everything FitR keeps on the device, in the shape stored by the app's stores. */
export interface BackupData {
  settings: { theme: 'dark' | 'light' | 'system'; sound: boolean; onboarded: boolean; profile: Profile }
  plans: { custom: Routine[]; plan: WeekPlan; planUpdatedAt: string; tombstones: Record<string, string> }
  history: { sessions: SessionRecord[]; favourites: string[]; favouritesUpdatedAt: string }
  goals: { weeklyWorkouts: number | null; weeklyMinutes: number | null }
  challenges: { joined: Record<string, string> }
}
export const BACKUP_FORMAT = 2
export const MAX_BACKUP_BYTES = 8 * 1024 * 1024

type R = Record<string, unknown>
const isObj = (v: unknown): v is R => typeof v === 'object' && v !== null && !Array.isArray(v)
const str = (v: unknown, max = 200): v is string => typeof v === 'string' && v.length <= max
const num = (v: unknown, min: number, max: number): v is number => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max
const arr = <T,>(v: unknown, ok: (x: unknown) => x is T, max: number): v is T[] => Array.isArray(v) && v.length <= max && v.every(ok)
const iso = (v: unknown): v is string => v === '' || (str(v, 40) && !Number.isNaN(Date.parse(v)))
const oneOf = <T extends string>(v: unknown, set: readonly T[]): v is T => typeof v === 'string' && (set as readonly string[]).includes(v)

const isItem = (x: unknown): x is RoutineItem => isObj(x) && str(x.exerciseId, 64) && num(x.sets, 1, 20) && num(x.rest, 0, 600)
  && (x.reps === undefined || num(x.reps, 1, 500)) && (x.seconds === undefined || num(x.seconds, 1, 7200))
const isRoutine = (x: unknown): x is Routine => isObj(x) && str(x.id, 64) && str(x.name, 80) && oneOf(x.level, ['beginner', 'intermediate', 'advanced'] as const)
  && str(x.description, 500) && arr(x.items, isItem, 50) && (x.updatedAt === undefined || iso(x.updatedAt))
const isSet = (x: unknown): boolean => isObj(x) && str(x.exerciseId, 64) && num(x.set, 1, 100) && (x.reps === undefined || num(x.reps, 0, 1000)) && (x.seconds === undefined || num(x.seconds, 0, 86400))
const isSession = (x: unknown): x is SessionRecord => isObj(x) && str(x.id, 64) && str(x.routineId, 64) && str(x.routineName, 120) && iso(x.startedAt) && x.startedAt !== ''
  && num(x.durationSec, 0, 86400) && Array.isArray(x.sets) && x.sets.length <= 1000 && x.sets.every(isSet) && str(x.notes, 2000)
const strMap = (v: unknown): v is Record<string, string> => isObj(v) && Object.keys(v).length <= 500 && Object.entries(v).every(([k, x]) => k.length <= 64 && iso(x))
const isStr64 = (x: unknown): x is string => str(x, 64)

function profileOk(p: unknown): p is Profile {
  return isObj(p) && str(p.name, 30) && oneOf(p.level, ['beginner', 'intermediate', 'advanced'] as const) && arr(p.interests, isStr64, 50) && arr(p.activities, isStr64, 50)
    && arr(p.workoutDays, (d): d is number => num(d, 0, 6) && Number.isInteger(d), 7)
    && isObj(p.reminder) && typeof p.reminder.enabled === 'boolean' && str(p.reminder.time, 5) && /^([01]\d|2[0-3]):[0-5]\d$/.test(p.reminder.time as string)
}
function planOk(p: unknown): p is WeekPlan {
  return isObj(p) && Object.entries(p).every(([d, ids]) => /^[0-6]$/.test(d) && arr(ids, isStr64, 10))
}

export type ParseResult = { ok: true; data: BackupData; counts: { workouts: number; routines: number } } | { ok: false; error: string }

/** Validate a backup file's text. Nothing is applied here; unknown fields are dropped and every value is range-checked. */
export function parseBackup(text: string): ParseResult {
  if (text.length > MAX_BACKUP_BYTES) return { ok: false, error: 'That file is too large to be a FitR backup.' }
  let raw: unknown; try { raw = JSON.parse(text) } catch { return { ok: false, error: 'That file is not valid JSON.' } }
  if (!isObj(raw) || raw.app !== 'FitR') return { ok: false, error: 'This does not look like a FitR backup file.' }
  const { settings, plans, history, goals, challenges } = raw as R
  const bad = (what: string): ParseResult => ({ ok: false, error: `The ${what} in this file is not in a format FitR recognises, so nothing was restored.` })

  if (!isObj(settings) || !oneOf(settings.theme, ['dark', 'light', 'system'] as const) || typeof settings.sound !== 'boolean' || typeof settings.onboarded !== 'boolean' || !profileOk(settings.profile)) return bad('settings')
  if (!isObj(plans) || !arr(plans.custom, isRoutine, 200) || !planOk(plans.plan) || !iso(plans.planUpdatedAt ?? '') || !strMap(plans.tombstones ?? {})) return bad('routines and plan')
  if (!isObj(history) || !arr(history.sessions, isSession, 20000) || !arr(history.favourites, isStr64, 500) || !iso(history.favouritesUpdatedAt ?? '')) return bad('workout history')
  if (goals !== null && goals !== undefined && (!isObj(goals) || !(goals.weeklyWorkouts === null || num(goals.weeklyWorkouts, 1, 14)) || !(goals.weeklyMinutes === null || num(goals.weeklyMinutes, 1, 5000)))) return bad('goals')
  if (challenges !== null && challenges !== undefined && (!isObj(challenges) || !strMap(challenges.joined))) return bad('challenges')

  const data: BackupData = {
    settings: { theme: settings.theme, sound: settings.sound, onboarded: settings.onboarded, profile: settings.profile },
    plans: { custom: plans.custom, plan: plans.plan, planUpdatedAt: (plans.planUpdatedAt as string) ?? '', tombstones: (plans.tombstones as Record<string, string>) ?? {} },
    history: { sessions: history.sessions, favourites: history.favourites, favouritesUpdatedAt: (history.favouritesUpdatedAt as string) ?? '' },
    goals: isObj(goals) ? { weeklyWorkouts: goals.weeklyWorkouts as number | null, weeklyMinutes: goals.weeklyMinutes as number | null } : { weeklyWorkouts: null, weeklyMinutes: null },
    challenges: isObj(challenges) ? { joined: challenges.joined as Record<string, string> } : { joined: {} },
  }
  return { ok: true, data, counts: { workouts: data.history.sessions.length, routines: data.plans.custom.length } }
}
