import { describe, expect, it } from 'vitest'
import { addToDay, clampItem, dayStatus, estimateMinutes, itemFor, move, prunePlan, removeFromDay, validateRoutine, weekStart, weekSummary, dateForWeekday, MAX_PER_DAY } from './planner'
import type { Exercise } from './exercises'

describe('routine helpers', () => {
  it('itemFor uses time for timed exercises and reps otherwise', () => {
    const base = { id: 'a', defaultSets: 3, restSeconds: 45 } as Exercise
    expect(itemFor({ ...base, type: 'time', defaultSeconds: 20 })).toEqual({ exerciseId: 'a', sets: 3, rest: 45, seconds: 20 })
    expect(itemFor({ ...base, type: 'reps', defaultReps: 12 })).toEqual({ exerciseId: 'a', sets: 3, rest: 45, reps: 12 })
  })
  it('clamps values to safe ranges', () => {
    expect(clampItem({ exerciseId: 'a', sets: 99, reps: 0, rest: -5 })).toEqual({ exerciseId: 'a', sets: 10, reps: 1, rest: 0 })
    expect(clampItem({ exerciseId: 'a', sets: 0, seconds: 1000, rest: 999 })).toMatchObject({ sets: 1, seconds: 600, rest: 300 })
  })
  it('validates', () => {
    const known = new Set(['a'])
    expect(validateRoutine(' ', [{ exerciseId: 'a', sets: 1, reps: 1, rest: 0 }], known)).toMatch(/name/)
    expect(validateRoutine('x', [], known)).toMatch(/at least one/)
    expect(validateRoutine('x', [{ exerciseId: 'z', sets: 1, reps: 1, rest: 0 }], known)).toMatch(/no longer/)
    expect(validateRoutine('x', [{ exerciseId: 'a', sets: 1, reps: 1, rest: 0 }], known)).toBeNull()
  })
  it('moves items and ignores out-of-range moves', () => {
    expect(move([1, 2, 3], 0, 1)).toEqual([2, 1, 3]); expect(move([1, 2, 3], 0, -1)).toEqual([1, 2, 3]); expect(move([1, 2, 3], 2, 3)).toEqual([1, 2, 3])
  })
  it('estimates at least a minute', () => { expect(estimateMinutes([{ exerciseId: 'a', sets: 1, seconds: 5, rest: 0 }])).toBe(1) })
})

describe('weekly plan', () => {
  it('adds without duplicates and caps per day', () => {
    let p = addToDay({}, 1, 'a'); p = addToDay(p, 1, 'a'); expect(p[1]).toEqual(['a'])
    for (const id of ['b', 'c', 'd']) p = addToDay(p, 1, id)
    expect(p[1]).toHaveLength(MAX_PER_DAY)
  })
  it('removes and drops empty days; prunes missing routines', () => {
    expect(removeFromDay({ 1: ['a'] }, 1, 'a')).toEqual({})
    expect(prunePlan({ 1: ['a', 'x'], 2: ['x'] }, new Set(['a']))).toEqual({ 1: ['a'] })
  })
  it('week starts on Monday', () => {
    const wed = new Date(2026, 11, 16) // Wed 16 Dec 2026
    expect(weekStart(wed).getDay()).toBe(1); expect(weekStart(wed).getDate()).toBe(14)
    expect(weekStart(new Date(2026, 11, 20)).getDate()).toBe(14) // Sunday belongs to the Monday-start week
    expect(dateForWeekday(weekStart(wed), 0).getDate()).toBe(20)
  })
  it('ticks off planned entries from saved sessions of that day only', () => {
    const mon = new Date(2026, 11, 14)
    const sessions = [{ routineId: 'a', startedAt: new Date(2026, 11, 14, 9).toISOString() }, { routineId: 'b', startedAt: new Date(2026, 11, 15, 9).toISOString() }]
    expect(dayStatus({ 1: ['a', 'b'] }, mon, sessions)).toEqual([{ routineId: 'a', done: true }, { routineId: 'b', done: false }])
    expect(weekSummary({ 1: ['a', 'b'], 2: ['b'] }, mon, sessions)).toEqual({ planned: 3, done: 2 })
  })
})
