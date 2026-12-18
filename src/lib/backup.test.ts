import { describe, expect, it } from 'vitest'
import { parseBackup } from './backup'

const good = () => ({
  app: 'FitR', exportedAt: '2026-06-01T10:00:00Z',
  settings: { theme: 'dark', sound: true, onboarded: true, profile: { name: 'Sam', level: 'beginner', interests: [], activities: [], workoutDays: [1, 3], reminder: { enabled: false, time: '18:00' } } },
  plans: { custom: [{ id: 'my-1', name: 'Morning', level: 'beginner', description: '', items: [{ exerciseId: 'squats', sets: 3, reps: 10, rest: 30 }] }], plan: { 1: ['my-1'] }, planUpdatedAt: '2026-06-01T10:00:00Z', tombstones: {} },
  history: { sessions: [{ id: 's1', routineId: 'my-1', routineName: 'Morning', startedAt: '2026-06-01T09:00:00Z', durationSec: 600, sets: [{ exerciseId: 'squats', set: 1, reps: 10 }], notes: '' }], favourites: ['squats'], favouritesUpdatedAt: '' },
  goals: { weeklyWorkouts: 3, weeklyMinutes: null }, challenges: { joined: { c1: '2026-06-01T09:00:00Z' } },
})
const text = (o: unknown) => JSON.stringify(o)

describe('parseBackup', () => {
  it('accepts a real export and counts what is inside', () => {
    const r = parseBackup(text(good())); expect(r.ok).toBe(true)
    if (r.ok) { expect(r.counts).toEqual({ workouts: 1, routines: 1 }); expect(r.data.settings.profile.name).toBe('Sam') }
  })
  it('accepts a file from before goals and challenges existed', () => { const g = good() as Record<string, unknown>; delete g.goals; delete g.challenges; expect(parseBackup(text(g)).ok).toBe(true) })
  it('rejects non-JSON, other apps and oversized files', () => {
    expect(parseBackup('{nope').ok).toBe(false)
    expect(parseBackup(text({ app: 'Other' })).ok).toBe(false)
    expect(parseBackup('x'.repeat(9 * 1024 * 1024)).ok).toBe(false)
  })
  it('rejects out-of-range or wrongly typed values', () => {
    const g = good(); g.history.sessions[0].durationSec = -5; expect(parseBackup(text(g)).ok).toBe(false)
    const h = good(); h.settings.profile.workoutDays = [9]; expect(parseBackup(text(h)).ok).toBe(false)
    const i = good(); (i.settings as { theme: string }).theme = 'neon'; expect(parseBackup(text(i)).ok).toBe(false)
    const j = good(); j.plans.plan = { 9: ['x'] } as never; expect(parseBackup(text(j)).ok).toBe(false)
    const k = good(); (k.history.sessions[0] as { startedAt: string }).startedAt = 'yesterday'; expect(parseBackup(text(k)).ok).toBe(false)
  })
  it('drops unknown fields instead of passing them on', () => {
    const g = good() as Record<string, unknown>; (g.settings as Record<string, unknown>).evil = '<script>'; (g.history as Record<string, unknown>).__proto__ = { polluted: true }
    const r = parseBackup(text(g)); expect(r.ok).toBe(true)
    if (r.ok) { expect('evil' in r.data.settings).toBe(false); expect(({} as Record<string, unknown>).polluted).toBeUndefined() }
  })
})
