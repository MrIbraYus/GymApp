import { describe, expect, it } from 'vitest'
import { challengeProgress, dayStreaks, levelInfo, newlyUnlocked, statsOf, totalXp, weekStreak, xpForSession, type Sess } from './progress'

let n = 0
const s = (y: number, m: number, d: number, sets = 3, durationSec = 600, routineId = 'r'): Sess => ({ id: String(n++), routineId, startedAt: new Date(y, m - 1, d, 9).toISOString(), durationSec, sets: Array.from({ length: sets }, () => ({ exerciseId: 'e' })) })
const T = new Date(2026, 11, 18, 20) // Fri 18 Dec 2026

describe('day streaks', () => {
  it('counts consecutive days and stays alive until today ends', () => {
    expect(dayStreaks([s(2026, 12, 16), s(2026, 12, 17)], T)).toMatchObject({ current: 2, best: 2, todayDone: false })
    expect(dayStreaks([s(2026, 12, 16), s(2026, 12, 17), s(2026, 12, 18)], T)).toMatchObject({ current: 3, todayDone: true })
  })
  it('resets after a missed day but remembers the best', () => {
    expect(dayStreaks([s(2026, 12, 10), s(2026, 12, 11), s(2026, 12, 12), s(2026, 12, 16)], T)).toMatchObject({ current: 0, best: 3 })
  })
  it('several workouts a day count once; empty sessions are ignored', () => {
    expect(dayStreaks([s(2026, 12, 18), s(2026, 12, 18), s(2026, 12, 17, 0)], T)).toMatchObject({ current: 1, best: 1 })
  })
  it('works across month boundaries', () => { expect(dayStreaks([s(2026, 11, 30), s(2026, 12, 1)], new Date(2026, 11, 1, 12)).current).toBe(2) })
})

describe('week streak', () => {
  it('counts weeks that met the target; current week in progress does not break it', () => {
    const lastWeek = [s(2026, 12, 7), s(2026, 12, 9)]; const prev = [s(2026, 11, 30), s(2026, 12, 2)]
    expect(weekStreak([...lastWeek, ...prev], T, 2)).toMatchObject({ streak: 2, thisWeek: 0 })
    expect(weekStreak([...lastWeek, ...prev, s(2026, 12, 14), s(2026, 12, 15)], T, 2).streak).toBe(3)
  })
  it('a missed week resets it', () => { expect(weekStreak([s(2026, 11, 30), s(2026, 12, 2)], T, 2).streak).toBe(0) })
})

describe('xp', () => {
  it('caps per session and per day', () => {
    expect(xpForSession(s(2026, 12, 1, 100, 99999))).toBe(20 + 60 + 45)
    expect(xpForSession(s(2026, 12, 1, 0))).toBe(0)
    const four = [1, 2, 3, 4].map(() => s(2026, 12, 1, 5, 600)); const one = xpForSession(four[0])
    expect(totalXp(four)).toBe(one * 3)
  })
  it('levels rise smoothly', () => {
    expect(levelInfo(0)).toMatchObject({ level: 1, from: 0, to: 60 }); expect(levelInfo(60).level).toBe(2); expect(levelInfo(239).level).toBe(2); expect(levelInfo(240).level).toBe(3)
    expect(levelInfo(90).fraction).toBeCloseTo(30 / 180)
  })
})

describe('achievements', () => {
  it('reports only newly unlocked ones', () => {
    const before = [s(2026, 12, 17)]; const after = [...before, s(2026, 12, 18)]
    expect(newlyUnlocked([], before, T).map((a) => a.id)).toContain('first-workout')
    expect(newlyUnlocked(before, after, T).map((a) => a.id)).not.toContain('first-workout')
    expect(statsOf(after, T)).toMatchObject({ workouts: 2, bestStreak: 2 })
  })
})

describe('challenges', () => {
  const c = { id: 'c', name: 'c', description: '', days: 7, metric: 'workouts' as const, target: 3 }
  it('counts only sessions inside the window from the start day', () => {
    const ss = [s(2026, 12, 13), s(2026, 12, 14), s(2026, 12, 16), s(2026, 12, 21)]
    expect(challengeProgress(c, new Date(2026, 11, 14, 8).toISOString(), ss, T)).toMatchObject({ value: 2, done: false, ended: false, daysLeft: 3 })
  })
  it('completes and expires', () => {
    expect(challengeProgress(c, new Date(2026, 11, 14).toISOString(), [s(2026, 12, 14), s(2026, 12, 15), s(2026, 12, 16)], T).done).toBe(true)
    expect(challengeProgress(c, new Date(2026, 11, 1).toISOString(), [], T)).toMatchObject({ ended: true, done: false })
    expect(challengeProgress({ ...c, metric: 'activeDays' }, new Date(2026, 11, 14).toISOString(), [s(2026, 12, 14), s(2026, 12, 14)], T).value).toBe(1)
  })
})
