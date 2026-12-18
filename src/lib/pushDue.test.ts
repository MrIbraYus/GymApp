import { describe, expect, it } from 'vitest'
import { isDue, localParts, messageFor } from '../../supabase/functions/_shared/due'

// 2026-06-03 is a Wednesday (day 3). 18:30 UTC = 19:30 in London (BST) = 13:30 in New York (EDT).
const now = new Date('2026-06-03T18:30:00Z')
const base = { now, timeZone: 'UTC', time: '18:00', days: [3], lastSentOn: null, sessionStarts: [] as string[] }

describe('localParts', () => {
  it('uses the device time zone', () => {
    expect(localParts(now, 'Europe/London')).toEqual({ key: '2026-06-03', day: 3, minutes: 19 * 60 + 30 })
    expect(localParts(now, 'Pacific/Auckland')).toMatchObject({ key: '2026-06-04', day: 4 })
  })
  it('falls back to UTC for an unknown zone', () => expect(localParts(now, 'Nope/Zone')).toMatchObject({ key: '2026-06-03', minutes: 18 * 60 + 30 }))
})

describe('isDue', () => {
  it('sends after the chosen time on a training day', () => expect(isDue(base)).toEqual({ due: true, localDay: '2026-06-03' }))
  it('waits until the chosen time in the device zone', () => {
    expect(isDue({ ...base, timeZone: 'America/New_York' }).due).toBe(false) // 13:30 local, reminder at 18:00
    expect(isDue({ ...base, timeZone: 'America/New_York', time: '13:00' }).due).toBe(true)
  })
  it('does not send on rest days', () => expect(isDue({ ...base, days: [1, 5] }).due).toBe(false))
  it('sends at most once per local day', () => expect(isDue({ ...base, lastSentOn: '2026-06-03' }).due).toBe(false))
  it('skips people who already trained today, but not yesterday', () => {
    expect(isDue({ ...base, sessionStarts: ['2026-06-03T07:00:00Z'] }).due).toBe(false)
    expect(isDue({ ...base, sessionStarts: ['2026-06-02T07:00:00Z'] }).due).toBe(true)
  })
  it('never sends a stale reminder long after the time', () => {
    expect(isDue({ ...base, time: '12:00' }).due).toBe(false)
    expect(isDue({ ...base, now: new Date('2026-06-03T20:59:00Z') }).due).toBe(true) // 179 min after
    expect(isDue({ ...base, now: new Date('2026-06-03T21:00:00Z') }).due).toBe(false) // window is 180 min
  })
  it('rejects malformed times', () => expect(isDue({ ...base, time: '' }).due).toBe(false))
})

describe('messageFor', () => {
  it('is stable for a day and never guilt-based', () => {
    const m = messageFor('2026-06-03'); expect(messageFor('2026-06-03')).toEqual(m)
    expect(`${m.title} ${m.body}`).not.toMatch(/streak|miss|lose|lazy|don't/i)
  })
})
