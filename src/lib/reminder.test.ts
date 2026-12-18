import { describe, expect, it } from 'vitest'
import { dayKeyOf, minutesOf, reminderDue } from './reminder'

const base = { enabled: true, time: '18:00', isTraining: true, doneToday: false, dismissedOn: null, now: new Date(2026, 5, 3, 18, 30) }
describe('reminderDue', () => {
  it('shows after the time on a training day', () => expect(reminderDue(base)).toBe(true))
  it('waits until the chosen time', () => expect(reminderDue({ ...base, now: new Date(2026, 5, 3, 17, 59) })).toBe(false))
  it('is off when disabled, on rest days, or already done', () => {
    expect(reminderDue({ ...base, enabled: false })).toBe(false)
    expect(reminderDue({ ...base, isTraining: false })).toBe(false)
    expect(reminderDue({ ...base, doneToday: true })).toBe(false)
  })
  it('respects a dismissal for today only', () => {
    expect(reminderDue({ ...base, dismissedOn: dayKeyOf(base.now) })).toBe(false)
    expect(reminderDue({ ...base, dismissedOn: '2026-06-02' })).toBe(true)
  })
  it('ignores malformed times', () => { expect(minutesOf('25:00')).toBeNull(); expect(minutesOf('nope')).toBeNull(); expect(reminderDue({ ...base, time: '' })).toBe(false) })
})
