import { describe, expect, it } from 'vitest'
import { initSession, progress, reduce, summarize } from './workoutSession'

const items = [{ exerciseId: 'a', sets: 2, reps: 10, rest: 30 }, { exerciseId: 'b', sets: 1, seconds: 20, rest: 15 }]

describe('workout session', () => {
  it('completes a set then rests, then moves to the next set', () => {
    let s = initSession(items)
    s = reduce(s, { t: 'COMPLETE_SET' })
    expect(s.phase).toBe('rest'); expect(s.restLeft).toBe(30); expect(s.log).toHaveLength(1)
    s = reduce(s, { t: 'TICK', dt: 30 })
    expect(s.phase).toBe('work'); expect(s.set).toBe(2); expect(s.index).toBe(0)
  })
  it('advances to the next exercise after its final set', () => {
    let s = initSession(items)
    s = reduce(reduce(s, { t: 'COMPLETE_SET' }), { t: 'SKIP_REST' })
    s = reduce(reduce(s, { t: 'COMPLETE_SET' }), { t: 'SKIP_REST' })
    expect(s.index).toBe(1); expect(s.set).toBe(1); expect(s.workLeft).toBe(20)
  })
  it('auto-completes timed sets and ends in the summary phase (not saved automatically)', () => {
    let s = initSession(items); s = reduce(s, { t: 'GOTO', index: 1 })
    s = reduce(s, { t: 'TICK', dt: 20 })
    expect(s.phase).toBe('summary'); expect(s.log.at(-1)).toMatchObject({ exerciseId: 'b', seconds: 20 })
  })
  it('does not advance time while paused', () => {
    let s = initSession(items); s = reduce(s, { t: 'PAUSE' }); s = reduce(s, { t: 'TICK', dt: 5 })
    expect(s.elapsed).toBe(0); s = reduce(reduce(s, { t: 'RESUME' }), { t: 'TICK', dt: 5 }); expect(s.elapsed).toBe(5)
  })
  it('never logs the same set twice', () => {
    let s = initSession(items); s = reduce(s, { t: 'COMPLETE_SET' }); s = reduce(s, { t: 'SKIP_REST' }); s = reduce(s, { t: 'RESTART_EXERCISE' })
    s = reduce(s, { t: 'COMPLETE_SET' }); s = reduce(s, { t: 'GOTO', index: 0 }); s = reduce(s, { t: 'COMPLETE_SET' })
    expect(s.log.filter((l) => l.set === 1)).toHaveLength(1)
  })
  it('skipping an exercise logs nothing and records it as skipped', () => {
    let s = initSession(items); s = reduce(s, { t: 'SKIP_EXERCISE' })
    expect(s.index).toBe(1); expect(s.skipped).toEqual(['a']); expect(s.log).toHaveLength(0)
  })
  it('ADD_REST extends only during rest; END goes to summary; progress and summary are sensible', () => {
    let s = initSession(items); s = reduce(s, { t: 'ADD_REST', sec: 15 }); expect(s.restLeft).toBe(0)
    s = reduce(s, { t: 'COMPLETE_SET', reps: 8 }); s = reduce(s, { t: 'ADD_REST', sec: 15 }); expect(s.restLeft).toBe(45)
    expect(progress(s)).toBeCloseTo(1 / 3)
    s = reduce(s, { t: 'END' }); expect(s.phase).toBe('summary'); expect(summarize(s)).toMatchObject({ sets: 1, reps: 8, exercises: 1 })
  })
})
