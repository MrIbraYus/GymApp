export interface ReminderInput {
  enabled: boolean
  /** "HH:MM" local time */
  time: string
  /** Today is a training day (planned or chosen) */
  isTraining: boolean
  /** Something was already completed today */
  doneToday: boolean
  /** Local day key the person last dismissed the reminder on, if any */
  dismissedOn: string | null
  now: Date
}

export const dayKeyOf = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Minutes since midnight for "HH:MM"; null if malformed. */
export function minutesOf(time: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time); if (!m) return null
  const h = Number(m[1]); const min = Number(m[2])
  return h > 23 || min > 59 ? null : h * 60 + min
}

/** Whether the in-app reminder card should be visible. It shows once the chosen time has passed on a training day, until the workout is done or dismissed. */
export function reminderDue(i: ReminderInput): boolean {
  if (!i.enabled || !i.isTraining || i.doneToday) return false
  if (i.dismissedOn === dayKeyOf(i.now)) return false
  const at = minutesOf(i.time); if (at === null) return false
  return i.now.getHours() * 60 + i.now.getMinutes() >= at
}
