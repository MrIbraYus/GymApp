import { describe, expect, it } from 'vitest'
import { cleanPlan, mergeLww, mergeRoutineSets, mergeSessions } from './syncMerge'
import type { Routine } from './exercises'

const r = (id: string, name: string, updatedAt: string): Routine => ({ id, name, level: 'beginner', description: '', items: [], updatedAt })
describe('syncMerge', () => {
  it('keeps the newest edit of a routine and unions new ones', () => {
    const m = mergeRoutineSets({ routines: [r('my-a', 'old', '2026-01-01T00:00:00Z'), r('my-b', 'B', '2026-01-02T00:00:00Z')], tombstones: {} },
      { routines: [r('my-a', 'new', '2026-01-03T00:00:00Z'), r('my-c', 'C', '2026-01-01T00:00:00Z')], tombstones: {} })
    expect(m.routines.map((x) => x.name)).toEqual(['new', 'B', 'C'])
  })
  it('a deletion beats an older copy, but a later edit beats the deletion', () => {
    const del = { 'my-a': '2026-01-05T00:00:00Z' }
    expect(mergeRoutineSets({ routines: [], tombstones: del }, { routines: [r('my-a', 'x', '2026-01-04T00:00:00Z')], tombstones: {} }).routines).toEqual([])
    const back = mergeRoutineSets({ routines: [], tombstones: del }, { routines: [r('my-a', 'x', '2026-01-06T00:00:00Z')], tombstones: {} })
    expect(back.routines).toHaveLength(1); expect(back.tombstones).toEqual({})
  })
  it('last write wins for plan/favourites, local on ties and when no remote', () => {
    expect(mergeLww({ updatedAt: '2026-01-01T00:00:00Z', v: 1 }, { updatedAt: '2026-01-02T00:00:00Z', v: 2 }).v).toBe(2)
    expect(mergeLww({ updatedAt: '2026-01-02T00:00:00Z', v: 1 }, { updatedAt: '2026-01-02T00:00:00Z', v: 2 }).v).toBe(1)
    expect(mergeLww({ updatedAt: '', v: 1 }, null).v).toBe(1)
  })
  it('unions sessions by id, newest first', () => {
    const m = mergeSessions([{ id: 'a', startedAt: '2026-01-01T00:00:00Z' }], [{ id: 'a', startedAt: '2026-01-01T00:00:00Z' }, { id: 'b', startedAt: '2026-01-02T00:00:00Z' }])
    expect(m.map((s) => s.id)).toEqual(['b', 'a'])
  })
  it('cleanPlan drops unknown routines', () => {
    expect(cleanPlan({ 1: ['beginner-full-body', 'my-x', 'my-y'] }, new Set(['my-x']), new Set(['beginner-full-body']))).toEqual({ 1: ['beginner-full-body', 'my-x'] })
  })
})
