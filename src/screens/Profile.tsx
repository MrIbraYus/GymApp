import { useState } from 'react'
import { Card } from '../components/ui/Card'
import { Chip } from '../components/ui/Chip'
import { Segmented } from '../components/ui/Segmented'
import { Button } from '../components/ui/Button'
import { Switch } from '../components/ui/Switch'
import { useSettings, type Level } from '../store/settings'
import { AccountCard } from '../components/AccountCard'
import { BackupControls } from '../components/BackupControls'
import { InstallCard, OfflineCard, RemindersCard } from '../components/DeviceCards'
import { Screen } from './Screen'

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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
      <Card reveal className="mb-4 p-5">
        <p className="font-bold">Privacy</p>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-muted">
          <li>Your workouts, routines and settings are stored on this device.</li>
          <li>FitR has no ads and no tracking, and does not sell or share your data.</li>
          <li>Only if you create an account are your routines, plan and workouts also stored in the cloud, and you can delete the account and that data at any time.</li>
          <li>Notifications are optional and only used for your workout reminder.</li>
        </ul>
      </Card>
      <Card reveal className="p-5">
        <p className="font-bold">Your data</p>
        <p className="mb-3 text-sm text-muted">Everything lives on this device, so deleting FitR deletes it. Save a backup file (routines, plan, workouts, settings) and restore it any time.</p>
        <div className="mb-5"><BackupControls /></div>
        <p className="font-bold">Reset</p>
        <p className="mb-3 text-sm text-muted">Resets settings and onboarding on this device.</p>
        {confirm ? (
          <div className="flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setConfirm(false)}>Cancel</Button>
            <Button className="flex-1" onClick={() => { resetAll(); setConfirm(false) }}>Yes, reset</Button></div>
        ) : <Button variant="soft" onClick={() => setConfirm(true)}>Reset app</Button>}
      </Card>
    </Screen>
  )
}
