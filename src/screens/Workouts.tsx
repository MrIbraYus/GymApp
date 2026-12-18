import { Link, useNavigate } from 'react-router-dom'
import { Reveal, stagger } from '../components/motion'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Icon } from '../components/ui/Icon'
import type { Routine } from '../lib/exercises'
import { estimateMinutes } from '../lib/planner'
import { useRoutines } from '../lib/useRoutines'
import { useHistory } from '../store/history'
import { Screen } from './Screen'

function RoutineCard({ r, names, mine, index }: { r: Routine; names: string; mine: boolean; index: number }) {
  const nav = useNavigate()
  return (
    <Reveal delay={stagger(index, 0.05, 4)}>
      <Card className="p-5">
        <div className="flex items-start justify-between gap-3"><h3 className="text-xl font-extrabold leading-tight">{r.name}</h3>
          <span className="shrink-0 rounded-pill bg-surface2 px-3 py-1 text-xs font-bold capitalize">{r.level}</span></div>
        <p className="mt-1 text-sm text-muted">{r.description}</p>
        <p className="mt-2 text-sm font-semibold">{r.items.length} exercises · ~{estimateMinutes(r.items)} min</p>
        {names && <p className="mt-1 line-clamp-1 text-xs text-muted">{names}</p>}
        <div className="mt-4 flex gap-2"><Button className="flex-1" onClick={() => nav(`/play/${r.id}`)}>Start workout</Button>
          {mine && <Button variant="soft" onClick={() => nav(`/builder/${r.id}`)}>Edit</Button>}</div>
      </Card>
    </Reveal>)
}

export function Workouts() {
  const cat = useRoutines(); const nav = useNavigate(); const sessions = useHistory((s) => s.sessions)
  const mine = cat.routines.filter((r) => r.id.startsWith('my-')); const builtIn = cat.routines.filter((r) => !r.id.startsWith('my-'))
  const names = (r: Routine) => r.items.map((i) => cat.exercises.find((e) => e.id === i.exerciseId)?.name).join(' · ')
  return (
    <Screen title="Workouts" subtitle="Guided sessions with Coach Aibee">
      {cat.status === 'loading' && <div className="space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-card bg-surface2" />)}</div>}
      {cat.status === 'error' && <Card className="p-6 text-center"><p className="font-bold">Couldn't load workouts</p><Button variant="soft" className="mt-3" onClick={cat.retry}>Retry</Button></Card>}
      <Reveal className="mb-7 grid grid-cols-2 gap-3">
        <Button onClick={() => nav('/builder/new')}>Create routine</Button>
        <Button variant="soft" onClick={() => nav('/planner')}>Weekly plan</Button>
      </Reveal>
      {mine.length > 0 && (<>
        <h2 className="mb-3 text-lg font-bold">My routines</h2>
        <div className="mb-7 space-y-3">{mine.map((r, i) => <RoutineCard key={r.id} r={r} names="" mine index={i} />)}</div></>)}
      {builtIn.length > 0 && (<>
        <h2 className="mb-3 text-lg font-bold">Coach Aibee's routines</h2>
        <div className="space-y-3">{builtIn.map((r, i) => <RoutineCard key={r.id} r={r} names={names(r)} mine={false} index={i} />)}</div></>)}
      <h2 className="mb-3 mt-8 text-lg font-bold">Recent workouts</h2>
      {sessions.length === 0
        ? <Reveal><Card className="p-6 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-accent/15 text-accent-ink"><Icon name="run" /></span>
          <p className="mt-3 font-bold">Nothing here yet</p><p className="mt-1 text-sm text-muted">Workouts you finish and save will appear here.</p></Card></Reveal>
        : <ul className="space-y-2">{sessions.slice(0, 5).map((s, i) => (
          <li key={s.id}><Reveal delay={stagger(i, 0.05, 4)}><Card className="flex items-center justify-between p-4"><div><p className="font-bold">{s.routineName}</p>
            <p className="text-xs text-muted">{new Date(s.startedAt).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · {s.sets.length} sets · {Math.round(s.durationSec / 60)} min</p></div>
            <span className="text-accent-ink"><Icon name="check" size={20} strokeWidth={2.4} /></span></Card></Reveal></li>))}</ul>}
      <p className="mt-6 text-center text-sm"><Link to="/discover" className="touch-target inline-flex items-center px-3 font-semibold text-accent-ink">Browse the exercise library</Link></p>
    </Screen>
  )
}
