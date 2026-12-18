import { useRef, useState } from 'react'
import { Button } from './ui/Button'
import { parseBackup, BACKUP_FORMAT, type BackupData } from '../lib/backup'
import { useSettings } from '../store/settings'
import { usePlans } from '../store/plans'
import { useHistory } from '../store/history'
import { useGoals } from '../store/goals'
import { useChallenges } from '../store/challenges'

function collect(): BackupData {
  const s = useSettings.getState(); const p = usePlans.getState(); const h = useHistory.getState(); const g = useGoals.getState()
  return {
    settings: { theme: s.theme, sound: s.sound, onboarded: s.onboarded, profile: s.profile },
    plans: { custom: p.custom, plan: p.plan, planUpdatedAt: p.planUpdatedAt, tombstones: p.tombstones },
    history: { sessions: h.sessions, favourites: h.favourites, favouritesUpdatedAt: h.favouritesUpdatedAt },
    goals: { weeklyWorkouts: g.weeklyWorkouts, weeklyMinutes: g.weeklyMinutes },
    challenges: { joined: useChallenges.getState().joined },
  }
}

function download() {
  const blob = new Blob([JSON.stringify({ app: 'FitR', format: BACKUP_FORMAT, exportedAt: new Date().toISOString(), ...collect() }, null, 2)], { type: 'application/json' })
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `fitr-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** Replaces everything on this device with a validated backup. The stores persist themselves. */
function apply(d: BackupData) {
  useSettings.setState(d.settings); usePlans.setState(d.plans); useHistory.setState(d.history); useGoals.setState(d.goals); useChallenges.setState(d.challenges)
}

/** Export a backup file, and restore one (e.g. after reinstalling the app). */
export function BackupControls() {
  const input = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<{ data: BackupData; workouts: number; routines: number } | null>(null)
  const [msg, setMsg] = useState<{ text: string; bad?: boolean } | null>(null)

  const pick = async (file: File | undefined) => {
    setMsg(null); setPending(null); if (!file) return
    if (file.size > 8 * 1024 * 1024) return setMsg({ text: 'That file is too large to be a FitR backup.', bad: true })
    const r = parseBackup(await file.text())
    if (!r.ok) return setMsg({ text: r.error, bad: true })
    setPending({ data: r.data, ...r.counts })
  }

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button variant="soft" onClick={download}>Export my data</Button>
        <Button variant="soft" onClick={() => input.current?.click()}>Restore from backup</Button>
      </div>
      <input ref={input} type="file" accept="application/json,.json" className="hidden" aria-label="Choose a backup file" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
      {msg && <p role={msg.bad ? 'alert' : 'status'} className={`mt-3 text-sm ${msg.bad ? 'text-danger' : 'text-accent-ink'}`}>{msg.text}</p>}
      {pending && (
        <div role="alertdialog" aria-label="Confirm restore" className="mt-3 rounded-2xl bg-surface2 p-4">
          <p className="font-bold">Restore this backup?</p>
          <p className="mb-3 mt-1 text-sm text-muted">It contains {pending.workouts} saved workout{pending.workouts === 1 ? '' : 's'} and {pending.routines} routine{pending.routines === 1 ? '' : 's'}. This replaces what is on this device now.</p>
          <div className="flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setPending(null)}>Cancel</Button>
            <Button className="flex-1" onClick={() => { apply(pending.data); setPending(null); setMsg({ text: 'Backup restored.' }) }}>Restore</Button></div>
        </div>)}
    </div>
  )
}
