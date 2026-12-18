// Pure scheduling + message logic for push reminders. No Deno or browser APIs, so it is unit-tested with vitest
// (src/lib/pushDue.test.ts) and imported by the send-reminders Edge Function.

export interface DueInput {
  now: Date
  /** IANA time zone of the device, e.g. "Europe/London" */
  timeZone: string
  /** "HH:MM" local reminder time */
  time: string
  /** 0 = Sunday … 6 = Saturday */
  days: number[]
  /** Local date (YYYY-MM-DD) a reminder was last sent for */
  lastSentOn: string | null
  /** ISO timestamps of workouts the person already saved recently */
  sessionStarts: string[]
}

/** A reminder is only sent within this many minutes after the chosen time, so a late cron run never sends a stale nudge. */
export const SEND_WINDOW_MIN = 180

export function localParts(at: Date, timeZone: string): { key: string; day: number; minutes: number } {
  let parts: Intl.DateTimeFormatPart[]
  try {
    parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(at)
  } catch { // unknown time zone: fall back to UTC rather than failing the whole batch
    return localParts(at, 'UTC')
  }
  const get = (t: string) => parts.find((p) => p.type === t)!.value
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { key: `${get('year')}-${get('month')}-${get('day')}`, day, minutes: Number(get('hour')) * 60 + Number(get('minute')) }
}

export function minutesOf(time: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time); if (!m) return null
  const h = Number(m[1]); const min = Number(m[2])
  return h > 23 || min > 59 ? null : h * 60 + min
}

export function isDue(i: DueInput): { due: boolean; localDay: string } {
  const here = localParts(i.now, i.timeZone); const at = minutesOf(i.time)
  const no = { due: false, localDay: here.key }
  if (at === null || !i.days.includes(here.day)) return no
  if (i.lastSentOn === here.key) return no
  const since = here.minutes - at
  if (since < 0 || since >= SEND_WINDOW_MIN) return no
  if (i.sessionStarts.some((s) => localParts(new Date(s), i.timeZone).key === here.key)) return no
  return { due: true, localDay: here.key }
}

// Calm, non-guilt wording. Never mentions streaks or missing out.
const MESSAGES = [
  { title: 'Your workout time', body: 'A short session at your pace is waiting whenever you are ready.' },
  { title: 'Ready when you are', body: 'Even ten gentle minutes count today.' },
  { title: 'Time to move', body: 'Coach Aibee has your session set up.' },
  { title: 'A good moment to train', body: 'Warm up, take your time, and enjoy it.' },
]
export const messageFor = (localDay: string) => MESSAGES[[...localDay].reduce((a, c) => a + c.charCodeAt(0), 0) % MESSAGES.length]
