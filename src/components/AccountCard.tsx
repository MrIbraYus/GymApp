import { useState } from 'react'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { cloudEnabled } from '../lib/supabase'
import { runSync } from '../lib/useCloudSync'
import { useCatalogue } from '../lib/exercises'
import { useCloud } from '../store/cloud'

export function AccountCard() {
  const c = useCloud(); const cat = useCatalogue()
  const [mode, setMode] = useState<'in' | 'up'>('in'); const [email, setEmail] = useState(''); const [pw, setPw] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<string | null>(null)

  if (!cloudEnabled) return (
    <Card className="mb-4 p-5">
      <p className="font-bold">Account & cloud sync</p>
      <p className="mt-1 text-sm text-muted">Cloud sync is not set up in this build, so everything stays on this device. Your data is safe here and works offline.</p>
    </Card>)
  if (!c.ready) return <Card className="mb-4 h-24 animate-pulse p-5"><span className="sr-only">Loading account</span></Card>

  if (c.userId) return (
    <Card className="mb-4 p-5">
      <p className="font-bold">Account</p>
      <p className="mt-1 break-all text-sm text-muted">Signed in as {c.email}</p>
      <p className="mt-3 text-sm" role="status">
        {c.sync === 'syncing' ? 'Syncing…' : c.sync === 'error' ? <span className="text-danger">{c.error}</span>
          : c.lastSyncedAt ? `Synced ${new Date(c.lastSyncedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : 'Not synced yet'}
      </p>
      <p className="mt-1 text-xs text-muted">Syncs your routines, weekly plan, favourites and saved workouts.</p>
      <div className="mt-4 flex gap-2">
        <Button variant="soft" className="flex-1" disabled={c.sync === 'syncing' || cat.status !== 'ready'} onClick={() => void runSync(new Set(cat.routines.map((r) => r.id)))}>Sync now</Button>
        <Button variant="soft" className="flex-1" onClick={() => void c.signOut()}>Sign out</Button>
      </div>
      <p className="mt-3 text-xs text-muted">Signing out keeps the data already on this device.</p>
      {confirmDelete ? (
        <div role="alertdialog" aria-label="Confirm account deletion" className="mt-4 rounded-2xl bg-surface2 p-4">
          <p className="font-bold">Delete your account?</p>
          <p className="mb-3 mt-1 text-sm text-muted">This permanently removes your account and everything synced to the cloud. Data on this device is kept. This cannot be undone.</p>
          {msg && <p role="alert" className="mb-3 text-sm font-semibold text-danger">{msg}</p>}
          <div className="flex gap-2"><Button variant="soft" className="flex-1" onClick={() => { setConfirmDelete(false); setMsg(null) }}>Cancel</Button>
            <Button className="flex-1" disabled={busy} onClick={async () => { setBusy(true); const err = await c.deleteAccount(); setBusy(false); if (err) setMsg(err); else setConfirmDelete(false) }}>{busy ? 'Deleting…' : 'Delete account'}</Button></div>
        </div>
      ) : <button type="button" className="touch-target mt-3 text-sm font-semibold text-danger" onClick={() => { setConfirmDelete(true); setMsg(null) }}>Delete my account</button>}
    </Card>)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setMsg(null)
    if (!/^\S+@\S+\.\S+$/.test(email)) return setMsg('Enter a valid email address.')
    if (pw.length < 8) return setMsg('Use a password of at least 8 characters.')
    setBusy(true)
    const err = mode === 'in' ? await c.signIn(email.trim(), pw) : await c.signUp(email.trim(), pw)
    setBusy(false)
    if (err === 'CONFIRM') { setMsg('Check your inbox to confirm your email, then sign in.'); setMode('in'); setPw('') } else if (err) setMsg(err)
  }
  const input = 'mt-1 w-full rounded-2xl bg-surface2 px-4 py-3 font-semibold outline-none'
  return (
    <Card className="mb-4 p-5">
      <p className="font-bold">{mode === 'in' ? 'Sign in' : 'Create account'}</p>
      <p className="mt-1 text-sm text-muted">Optional. Back up your routines, plan and workouts and use them on another device.</p>
      <form onSubmit={submit} className="mt-4">
        <label htmlFor="em" className="text-sm font-semibold text-muted">Email</label>
        <input id="em" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} />
        <label htmlFor="pw" className="mt-3 block text-sm font-semibold text-muted">Password</label>
        <input id="pw" type="password" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} className={input} />
        {msg && <p role="alert" className="mt-3 text-sm font-semibold text-danger">{msg}</p>}
        <Button type="submit" className="mt-4 w-full" disabled={busy}>{busy ? 'Please wait…' : mode === 'in' ? 'Sign in' : 'Create account'}</Button>
      </form>
      <button type="button" className="mt-3 w-full text-center text-sm font-semibold text-accent-ink" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null) }}>
        {mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in'}</button>
    </Card>)
}
