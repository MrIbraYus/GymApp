import { Link, useNavigate } from 'react-router-dom'
import { estimateMinutes } from '../lib/planner'
import { useRoutines } from '../lib/useRoutines'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { useHistory } from '../store/history'
import { Screen } from './Screen'

export function Workouts() {
  const cat = useRoutines(); const nav = useNavigate(); const sessions = useHistory((s) => s.sessions)
  return (
    <Screen title="Workouts" subtitle="Guided sessions with Coach Aibee">
      {cat.status === 'loading' && <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-32 animate-pulse rounded-card bg-surface2" />)}</div>}
      {cat.status === 'error' && <Card className="p-6 text-center"><p className="font-bold">Couldn't load workouts</p><Button variant="soft" className="mt-3" onClick={cat.retry}>Retry</Button></Card>}
      <div className="mb-6 grid grid-cols-2 gap-3">
        <Button onClick={() => nav('/builder/new')}>Create routine</Button>
        <Button variant="soft" onClick={() => nav('/planner')}>Weekly plan</Button>
      </div>
      {cat.custom.length > 0 && <h2 className="mb-3 text-lg font-bold">My routines</h2>}
      <div className="space-y-3">
        {cat.routines.filter((r) => r.id.startsWith('my-')).map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-start justify-between"><h2 className="text-xl font-extrabold">{r.name}</h2>
              <span className="rounded-pill bg-surface2 px-3 py-1 text-xs font-bold capitalize">{r.level}</span></div>
            <p className="mt-1 text-sm text-muted">{r.description}</p>
            <p className="mt-2 text-sm font-semibold">{r.items.length} exercises · ~{estimateMinutes(r.items)} min</p>
            <div className="mt-4 flex gap-2"><Button className="flex-1" onClick={() => nav(`/play/${r.id}`)}>Start workout</Button>
              <Button variant="soft" onClick={() => nav(`/builder/${r.id}`)}>Edit</Button></div>
          </Card>))}
      </div>
      <h2 className="mb-3 mt-6 text-lg font-bold">Coach Aibee's routines</h2>
      <div className="space-y-3">
        {cat.routines.filter((r) => !r.id.startsWith('my-')).map((r) => (
          <Card key={r.id} className="p-5">
            <div className="flex items-start justify-between"><h2 className="text-xl font-extrabold">{r.name}</h2>
              <span className="rounded-pill bg-surface2 px-3 py-1 text-xs font-bold capitalize">{r.level}</span></div>
            <p className="mt-1 text-sm text-muted">{r.description}</p>
            <p className="mt-2 text-sm font-semibold">{r.items.length} exercises · ~{estimateMinutes(r.items)} min</p>
            <p className="mt-1 line-clamp-1 text-xs text-muted">{r.items.map((i) => cat.exercises.find((e) => e.id === i.exerciseId)?.name).join(' · ')}</p>
            <Button className="mt-4 w-full" onClick={() => nav(`/play/${r.id}`)}>Start workout</Button>
          </Card>))}
      </div>
      <h2 className="mb-3 mt-8 text-lg font-bold">Recent workouts</h2>
      {sessions.length === 0 ? <Card className="p-5 text-center text-sm text-muted">Finished workouts you save will appear here.</Card> : (
        <ul className="space-y-2">{sessions.slice(0, 5).map((s) => (
          <li key={s.id}><Card className="flex items-center justify-between p-4"><div><p className="font-bold">{s.routineName}</p>
            <p className="text-xs text-muted">{new Date(s.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {s.sets.length} sets · {Math.round(s.durationSec / 60)} min</p></div></Card></li>))}</ul>)}
      <p className="mt-6 text-center text-xs text-muted"><Link to="/discover" className="touch-target inline-flex items-center px-3 text-accent-ink">Browse exercises</Link></p>
    </Screen>
  )
}
