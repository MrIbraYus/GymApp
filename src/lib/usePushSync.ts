import { useEffect } from 'react'
import { pushConfigured, syncPushPrefs } from './push'
import { useCloud } from '../store/cloud'
import { useSettings } from '../store/settings'

/** Mount once: keeps this device's server-side reminder settings (time, days, time zone) current while signed in. */
export function usePushSync() {
  const userId = useCloud((s) => s.userId); const { reminder, workoutDays } = useSettings((s) => s.profile)
  const days = workoutDays.join(',')
  useEffect(() => {
    if (!pushConfigured || !userId) return
    const t = setTimeout(() => { void syncPushPrefs({ enabled: reminder.enabled, time: reminder.time, days: days ? days.split(',').map(Number) : [] }).catch(() => {}) }, 1500)
    return () => clearTimeout(t)
  }, [userId, reminder.enabled, reminder.time, days])
}
