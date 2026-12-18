import { useState } from 'react'
import { isStandalone } from '../lib/pwa'
import { Card } from '../components/ui/Card'
import { Chip } from '../components/ui/Chip'
import { Segmented } from '../components/ui/Segmented'
import { Button } from '../components/ui/Button'
import { Switch } from '../components/ui/Switch'
import { useSettings, type Level } from '../store/settings'
import { AccountCard } from '../components/AccountCard'
import { InstallCard, OfflineCard, RemindersCard } from '../components/DeviceCards'
import { Screen } from './Screen'

function exportData() {
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null')?.state ?? null } catch { return null } }
  const blob = new Blob([JSON.stringify({ app: 'FitR', exportedAt: new Date().toISOString(), settings: read('fitr-settings'), plans: read('fitr-plans'), history: read('fitr-history'), goals: read('fitr-goals'), challenges: read('fitr-challenges') }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fitr-data-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function DisplayInfo() {
  const [info] = useState(() => {
    const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;bottom:0;height:env(safe-area-inset-bottom);visibility:hidden'; document.body.appendChild(probe)
    const inset = Math.round(probe.getBoundingClientRect().height); probe.remove()
    return `${isStandalone() ? 'Installed app' : 'Browser'} · ${window.innerWidth}×${window.innerHeight} · screen ${screen.width}×${screen.height} · inset ${inset}`
  })
  return <p className="mt-2 text-center text-[11px] text-muted">{info}</p>
}

export function Profile() {
  const { profile, updateProfile, theme, setTheme, resetAll, sound, setSound } = useSettings()
  const [confirm, setConfirm] = useState(false)
  return (
    <Screen title="Profile" subtitle="Settings are saved on this device">
      <AccountCard />
      <Card reveal className="mb-4 p-5">
        <label className="text-sm font-bold text-muted" htmlFor="name">First name</label>
        <input id="name" maxLength={30} value={profile.name} onChange={(e) => updateProfile({ name: e.target.value })} placeholder="Your name"
          className="mt-2 w-full rounded-2xl bg-surface2 px-4 py-3 font-semibold outline-none" />
        <p className="mb-2 mt-5 text-sm font-bold text-muted">Experience level</p>
        <Segmented<Level> label="Experience" value={profile.level} onChange={(level) => updateProfile({ level })}
          options={[{ id: 'beginner', label: 'Beginner' }, { id: 'intermediate', label: 'Mid' }, { id: 'advanced', label: 'Advanced' }]} />
      </Card>
      <Card reveal className="mb-4 p-5">
        <p className="mb-3 font-bold">Weekly availability</p>
        <div className="flex flex-wrap gap-2">{DAYS.map((d, n) => {
          const on = profile.workoutDays.includes(n)
          return <Chip key={d} selected={on} onClick={() => updateProfile({ workoutDays: on ? profile.workoutDays.filter((x) => x !== n) : [...profile.workoutDays, n].sort() })}>{d}</Chip>
        })}</div>
      </Card>
      <Card reveal className="mb-4 p-5">
        <p className="mb-3 font-bold">Appearance</p>
        <Segmented label="Theme" value={theme} onChange={setTheme} options={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'System' }]} />
      </Card>
      <RemindersCard />
      <InstallCard />
      <OfflineCard />
      <Card reveal className="mb-4 flex items-center justify-between p-5">
        <div><p className="font-bold">Sound effects</p><p className="text-sm text-muted">Timer beeps and completion chimes</p></div>
        <Switch label="Sound effects" checked={sound} onChange={setSound} />
      </Card>
      <Card reveal className="p-5">
        <p className="font-bold">Your data</p>
        <p className="mb-3 text-sm text-muted">Download everything stored on this device (routines, plan, workouts, settings) as a file you own.</p>
        <Button variant="soft" className="mb-5" onClick={exportData}>Export my data</Button>
        <p className="font-bold">Reset</p>
        <p className="mb-3 text-sm text-muted">Resets settings and onboarding on this device.</p>
        {confirm ? (
          <div className="flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button className="flex-1" onClick={() => { resetAll(); setConfirm(false) }}>Yes, reset</Button></div>
        ) : <Button variant="soft" onClick={() => setConfirm(true)}>Reset app</Button>}
      </Card>
      <DisplayInfo />
    </Screen>
  )
}
