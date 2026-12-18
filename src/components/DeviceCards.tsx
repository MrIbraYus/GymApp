import { useEffect, useState } from 'react'
import { Card } from './ui/Card'
import { Button } from './ui/Button'
import { Switch } from './ui/Switch'
import { Icon } from './ui/Icon'
import { isIosBrowser, usePwa } from '../lib/pwa'
import { useCatalogue } from '../lib/exercises'
import { clearOfflineVideos, offlineStatus, saveVideosOffline, supported } from '../lib/offlineVideos'
import { useSettings } from '../store/settings'
import { useCloud } from '../store/cloud'
import { disablePush, enablePush, getPushState, pushConfigured, showTestNotification, type PushState } from '../lib/push'

/** Install FitR: native prompt where the browser offers one, step-by-step on iPhone, hidden once installed. */
export function InstallCard() {
  const { installed, canInstall, install } = usePwa()
  if (installed) return <Card reveal className="mb-4 flex items-center gap-3 p-5"><Icon name="phone" size={22} className="text-accent-ink" /><div><p className="font-bold">Installed</p><p className="text-sm text-muted">FitR is on your Home Screen.</p></div></Card>
  if (!canInstall && !isIosBrowser()) return null
  return (
    <Card reveal className="mb-4 p-5">
      <div className="flex items-center gap-3"><Icon name="phone" size={22} className="text-accent-ink" /><p className="font-bold">Add FitR to your Home Screen</p></div>
      {canInstall
        ? <><p className="mb-3 mt-2 text-sm text-muted">Opens full screen like an app and works offline.</p><Button onClick={() => void install()}>Install FitR</Button></>
        : <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted">
          <li>Tap the <b className="text-ink">Share</b> button in Safari.</li>
          <li>Choose <b className="text-ink">Add to Home Screen</b>.</li>
          <li>Tap <b className="text-ink">Add</b>.</li></ol>}
    </Card>
  )
}

/** Download the approved exercise clips so demos keep playing without a connection. */
export function OfflineCard() {
  const cat = useCatalogue(); const online = usePwa((s) => s.online)
  const [st, setSt] = useState<{ total: number; saved: number } | null>(null)
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null); const [err, setErr] = useState<string | null>(null)
  const exercises = cat.status === 'ready' ? cat.exercises : null
  const refresh = () => { if (exercises) void offlineStatus(exercises).then(setSt) }
  useEffect(refresh, [exercises]) // eslint-disable-line react-hooks/exhaustive-deps
  if (!supported() || !st || st.total === 0) return null
  const all = st.saved === st.total
  const run = async () => {
    setErr(null)
    try { await saveVideosOffline(exercises!, (done, total) => setBusy({ done, total })) } catch (e) { setErr(e instanceof Error ? e.message : 'Download failed') }
    setBusy(null); refresh()
  }
  return (
    <Card reveal className="mb-4 p-5">
      <p className="font-bold">Exercise videos offline</p>
      <p className="mb-3 text-sm text-muted">{all ? `All ${st.total} demo ${st.total === 1 ? 'file is' : 'files are'} saved on this device.` : `${st.saved} of ${st.total} demo files saved. Download them to watch without a connection.`}</p>
      {err && <p role="alert" className="mb-3 text-sm text-danger">{err}</p>}
      {all ? <Button variant="soft" onClick={() => void clearOfflineVideos().then(refresh)}>Remove downloads</Button>
        : <Button disabled={!!busy || !online} onClick={() => void run()}>{busy ? `Downloading ${busy.done}/${busy.total}…` : online ? 'Download for offline' : 'Connect to download'}</Button>}
    </Card>
  )
}

const PUSH_HELP: Partial<Record<PushState, string>> = {
  'needs-install': 'On iPhone, notifications work once FitR is added to your Home Screen. Install it above, then open it from there.',
  'needs-signin': 'Sign in to your account (above) to get notifications on this device.',
  denied: 'Notifications are blocked for FitR. Allow them in your phone settings, then come back.',
  unsupported: 'This browser does not support notifications.',
}

/** Phone notifications for the reminder. Only shown when this build has cloud sync and a push key configured. */
function PushRow({ prefs }: { prefs: { enabled: boolean; time: string; days: number[] } }) {
  const userId = useCloud((s) => s.userId); const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null)
  useEffect(() => { let live = true; void getPushState(!!userId).then((s) => live && setState(s)); return () => { live = false } }, [userId])
  if (!state || state === 'unconfigured') return null
  const toggle = async (on: boolean) => {
    setBusy(true); setMsg(null)
    try { if (on) setState(await enablePush(prefs)); else { await disablePush(); setState('off') } } catch (e) { setMsg(e instanceof Error ? e.message : 'Something went wrong.') }
    setBusy(false)
  }
  const help = PUSH_HELP[state]
  return (
    <div className="mt-5 border-t pt-4">
      <div className="flex items-center justify-between"><div><p className="font-bold">Phone notification</p><p className="text-sm text-muted">Sent at your reminder time on training days</p></div>
        <Switch label="Phone notification" checked={state === 'on'} onChange={(v) => void toggle(v)} disabled={busy || !!help} /></div>
      {help && <p className="mt-2 text-xs text-muted">{help}</p>}
      {msg && <p role="alert" className="mt-2 text-xs text-danger">{msg}</p>}
      {state === 'on' && <Button variant="soft" className="mt-3" onClick={() => void showTestNotification().catch((e) => setMsg(e instanceof Error ? e.message : 'Could not show it.'))}>Show a test notification</Button>}
    </div>
  )
}

/** Reminder settings. Honest about delivery: the reminder shows inside FitR when you open it. */
export function RemindersCard() {
  const { profile, updateProfile } = useSettings(); const r = profile.reminder
  return (
    <Card reveal className="mb-4 p-5">
      <div className="flex items-center justify-between"><div><p className="font-bold">Workout reminder</p>
        <p className="text-sm text-muted">A gentle nudge on training days</p></div>
        <Switch label="Workout reminder" checked={r.enabled} onChange={(enabled) => updateProfile({ reminder: { ...r, enabled } })} /></div>
      <label className={`mt-4 flex items-center justify-between text-sm font-semibold ${r.enabled ? '' : 'opacity-40'}`}>Remind me after
        <input type="time" disabled={!r.enabled} value={r.time} onChange={(e) => updateProfile({ reminder: { ...r, time: e.target.value } })} className="rounded-xl bg-surface2 px-3 py-2" /></label>
      <p className="mt-3 text-xs text-muted">{pushConfigured ? 'It also appears at the top of Home when you open FitR after this time.' : 'The reminder appears at the top of Home when you open FitR after this time on a training day.'}</p>
      {pushConfigured && r.enabled && <PushRow prefs={{ enabled: r.enabled, time: r.time, days: profile.workoutDays }} />}
    </Card>
  )
}
