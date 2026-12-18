import { describe, expect, it } from 'vitest'
import { mergeAll, syncOnce, type CloudData, type LocalData, type Remote } from './sync'
import type { SessionRecord } from '../store/history'

const sess = (id: string, at: string): SessionRecord => ({ id, routineId: 'x', routineName: 'x', startedAt: at, durationSec: 1, sets: [], notes: '' })
const empty: LocalData = { routines: [], tombstones: {}, sessions: [], plan: {}, planUpdatedAt: '', favourites: [], favouritesUpdatedAt: '' }
const cloud0: CloudData = { routines: [], tombstones: {}, sessions: [], plan: null, favourites: null }

describe('sync engine', () => {
  it('first sign-in on a device with data uploads it and keeps it', async () => {
    const pushed: CloudData[] = []; const ids: string[][] = []
    const remote: Remote = { pull: async () => cloud0, push: async (d, c) => { pushed.push(d); ids.push(c.sessionIds) } }
    let applied: LocalData | null = null
    await syncOnce(remote, () => ({ ...empty, sessions: [sess('a', '2026-01-01T00:00:00Z')], plan: { 1: ['beginner-full-body'] }, planUpdatedAt: '2026-01-01T00:00:00Z' }), (d) => { applied = d }, new Set(['beginner-full-body']))
    expect(applied!.sessions).toHaveLength(1); expect(pushed[0].plan!.plan).toEqual({ 1: ['beginner-full-body'] }); expect(ids[0]).toEqual(['a'])
  })
  it('new device pulls the cloud copy; only unseen sessions are pushed', async () => {
    const remote: Remote = {
      pull: async () => ({ ...cloud0, sessions: [sess('a', '2026-01-01T00:00:00Z')], plan: { plan: { 2: ['my-z'] }, updatedAt: '2026-01-02T00:00:00Z' },
        routines: [{ id: 'my-z', name: 'Z', level: 'beginner', description: '', items: [], updatedAt: '2026-01-02T00:00:00Z' }] }),
      push: async (_d, c) => { expect(c.sessionIds).toEqual(['b']) },
    }
    let applied: LocalData | null = null
    await syncOnce(remote, () => ({ ...empty, sessions: [sess('b', '2026-01-03T00:00:00Z')] }), (d) => { applied = d }, new Set())
    expect(applied!.sessions.map((s) => s.id)).toEqual(['b', 'a']); expect(applied!.plan).toEqual({ 2: ['my-z'] }); expect(applied!.routines).toHaveLength(1)
  })
  it('a newer local plan wins and plan entries for deleted routines are dropped', () => {
    const m = mergeAll({ ...empty, plan: { 1: ['my-gone', 'built'] }, planUpdatedAt: '2026-02-01T00:00:00Z', tombstones: { 'my-gone': '2026-02-01T00:00:00Z' } },
      { ...cloud0, plan: { plan: { 3: ['x'] }, updatedAt: '2026-01-01T00:00:00Z' } }, new Set(['built']))
    expect(m.plan).toEqual({ 1: ['built'] })
  })
  it('a failed pull applies nothing and surfaces the error', async () => {
    let applied = false
    await expect(syncOnce({ pull: async () => { throw new Error('offline') }, push: async () => {} }, () => empty, () => { applied = true }, new Set())).rejects.toThrow('offline')
    expect(applied).toBe(false)
  })
})
