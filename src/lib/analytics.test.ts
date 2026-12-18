import { describe, expect, it } from 'vitest'
import { categoryBreakdown, goalProgress, periodRange, personalBests, reportText, summarizeRange, topExercises, weeklyBuckets, type ASession } from './analytics'
import type { Exercise } from './exercises'

const ex = (id: string, category: string, type: 'reps' | 'time' = 'reps') => ({ id, name: id.toUpperCase(), category, type }) as Exercise
const EX = [ex('sq', 'Legs'), ex('pl', 'Core', 'time'), ex('pu', 'Chest')]
let n = 0
const s = (m: number, d: number, sets: ASession['sets'], dur = 600): ASession => ({ id: String(n++), startedAt: new Date(2026, m - 1, d, 9).toISOString(), durationSec: dur, sets })
const T = new Date(2026, 11, 18, 20) // Fri

describe('analytics', () => {
  const data = [s(12, 14, [{ exerciseId: 'sq', reps: 10 }, { exerciseId: 'sq', reps: 12 }]), s(12, 15, [{ exerciseId: 'pl', seconds: 30 }], 300), s(12, 8, [{ exerciseId: 'pu', reps: 8 }]), s(12, 16, [], 999)]
  it('summarises a range, ignoring empty sessions', () => {
    expect(summarizeRange(data, new Date(2026, 11, 14), new Date(2026, 11, 21))).toEqual({ workouts: 2, minutes: 15, sets: 3, reps: 22, activeDays: 2 })
  })
  it('buckets by Monday week, oldest first', () => {
    const b = weeklyBuckets(data, T, 3); expect(b).toHaveLength(3); expect(b[2].workouts).toBe(2); expect(b[1].workouts).toBe(1); expect(b[0].workouts).toBe(0); expect(b[2].from.getDay()).toBe(1)
  })
  it('period ranges step back correctly', () => {
    expect(periodRange('week', T, 1).from.getDate()).toBe(7); const m = periodRange('month', T, 1); expect([m.from.getMonth(), m.to.getMonth()]).toEqual([10, 11])
    expect(periodRange('month', new Date(2026, 0, 15), 1).from.getFullYear()).toBe(2025)
  })
  it('breaks down categories and top exercises', () => {
    const r = periodRange('week', T, 0)
    expect(categoryBreakdown(data, EX, r.from, r.to).map((c) => [c.category, c.sets])).toEqual([['Legs', 2], ['Core', 1]])
    expect(topExercises(data, EX, r.from, r.to, 1)).toEqual([{ id: 'sq', name: 'SQ', sets: 2 }])
  })
  it('finds personal bests per kind', () => {
    expect(personalBests(data, EX).map((p) => [p.id, p.kind, p.value])).toEqual([['PL'.toLowerCase(), 'seconds', 30], ['pu', 'reps', 8], ['sq', 'reps', 12]])
  })
  it('report text is kind when empty', () => {
    expect(reportText('Week', { workouts: 0, minutes: 0, sets: 0, reps: 0, activeDays: 0 }, [])).toMatch(/rest period/)
    expect(reportText('Week', { workouts: 1, minutes: 10, sets: 2, reps: 5, activeDays: 1 }, [{ name: 'Squat' }])).toContain('1 workout ·')
  })
  it('goal progress', () => { expect(goalProgress(1, null)).toBeNull(); expect(goalProgress(5, 3)).toMatchObject({ done: true, fraction: 1 }) })
})
