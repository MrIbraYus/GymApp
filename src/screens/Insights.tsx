import { useMemo, useState } from 'react'
import { BackHeader } from '../components/BackHeader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Segmented } from '../components/ui/Segmented'
import { categoryBreakdown, goalProgress, personalBests, summarizeRange, weeklyBuckets } from '../lib/analytics'
import { useCatalogue } from '../lib/exercises'
import { periodRange } from '../lib/analytics'
import { useGoals } from '../store/goals'
import { useHistory } from '../store/history'

const short = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

function Goal({ label, unit, value, target, step, min, max, onSet }: { label: string; unit: string; value: number; target: number | null; step: number; min: number; max: number; onSet: (n: number | null) => void }) {
  const g = goalProgress(value, target)
  return (
    <div className="rounded-2xl bg-surface2 p-4">
      <div className="flex items-center justify-between"><p className="font-bold">{label}</p>
        {target === null ? <Button variant="soft" className="!px-4 !py-2 text-sm" onClick={() => onSet(min + step * 2)}>Set goal</Button>
          : <div className="flex items-center gap-1"><button type="button" aria-label={`Decrease ${label}`} disabled={target <= min} onClick={() => onSet(target - step)} className="touch-target grid h-10 w-10 place-items-center rounded-full bg-surface text-lg font-bold disabled:opacity-30">−</button>
            <span className="min-w-[4.5rem] text-center font-bold tabular-nums">{target} {unit}</span>
            <button type="button" aria-label={`Increase ${label}`} disabled={target >= max} onClick={() => onSet(target + step)} className="touch-target grid h-10 w-10 place-items-center rounded-full bg-surface text-lg font-bold disabled:opacity-30">+</button></div>}</div>
      {g && (<>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label={`${label} progress`} aria-valuemin={0} aria-valuemax={g.target} aria-valuenow={Math.min(g.value, g.target)}>
          <div className="h-full rounded-full bg-lime-grad transition-[width] duration-300" style={{ width: `${g.fraction * 100}%` }} /></div>
        <div className="mt-1.5 flex items-center justify-between text-xs text-muted"><span>{g.value} of {g.target} {unit} this week{g.done ? ' ✓' : ''}</span>
          <button type="button" className="font-semibold text-accent-ink" onClick={() => onSet(null)}>Remove</button></div></>)}
    </div>)
}

export function Insights() {
  const sessions = useHistory((s) => s.sessions); const { exercises } = useCatalogue(); const goals = useGoals()
  const [span, setSpan] = useState<'4' | '12'>('12'); const [metric, setMetric] = useState<'minutes' | 'workouts'>('minutes')
  const t = new Date()
  const buckets = useMemo(() => weeklyBuckets(sessions, new Date(), Number(span)), [sessions, span])
  const week = useMemo(() => { const r = periodRange('week', new Date(), 0); return summarizeRange(sessions, r.from, r.to) }, [sessions])
  const cats = useMemo(() => { const r = periodRange('month', new Date(), 0); return categoryBreakdown(sessions, exercises, r.from, r.to) }, [sessions, exercises])
  const pbs = useMemo(() => personalBests(sessions, exercises), [sessions, exercises])
  const max = Math.max(metric === 'minutes' ? 30 : 3, ...buckets.map((b) => b[metric]))
  const total = buckets.reduce((n, b) => n + b[metric], 0)

  return (
    <main className="mx-auto min-h-full max-w-md bg-hero px-5 pt-safe pb-32">
      <BackHeader title="Insights" subtitle="Trends, goals and personal bests" />

      <Card className="mb-4 p-5">
        <p className="mb-3 font-bold">Weekly goals</p>
        <div className="space-y-3">
          <Goal label="Workouts" unit="workouts" value={week.workouts} target={goals.weeklyWorkouts} step={1} min={1} max={14} onSet={(n) => goals.setGoals({ weeklyWorkouts: n })} />
          <Goal label="Minutes" unit="min" value={week.minutes} target={goals.weeklyMinutes} step={10} min={10} max={1500} onSet={(n) => goals.setGoals({ weeklyMinutes: n })} />
        </div>
        <p className="mt-3 text-xs text-muted">Goals are optional and reset each Monday. Choose something you can keep up.</p>
      </Card>

      <Card className="mb-4 p-5">
        <div className="mb-3 flex items-center justify-between gap-3"><p className="font-bold">Trend</p>
          <div className="w-40"><Segmented label="Weeks shown" value={span} onChange={setSpan} options={[{ id: '4', label: '4 wks' }, { id: '12', label: '12 wks' }]} /></div></div>
        <Segmented label="Metric" value={metric} onChange={setMetric} options={[{ id: 'minutes', label: 'Minutes' }, { id: 'workouts', label: 'Workouts' }]} />
        {total === 0 ? <p className="py-10 text-center text-sm text-muted">No workouts in this period yet.</p> : (
          <div className="mt-5 flex h-36 items-end gap-1" role="img" aria-label={`${metric} per week: ${buckets.map((b) => `week of ${short(b.from)} ${b[metric]}`).join(', ')}`}>
            {buckets.map((b, i) => (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end">
                <div className={`w-full rounded-t-md ${b[metric] ? 'bg-lime-grad' : 'bg-surface2'}`} style={{ height: `${Math.max(4, (b[metric] / max) * 100)}%` }} title={`${short(b.from)}: ${b[metric]}`} />
              </div>))}
          </div>)}
        <div className="mt-2 flex justify-between text-[11px] text-muted"><span>{short(buckets[0].from)}</span><span>This week</span></div>
        <p className="mt-2 text-sm text-muted">{total} {metric} in {span} weeks</p>
      </Card>

      <Card className="mb-4 p-5">
        <p className="font-bold">This month by muscle group</p>
        {cats.length === 0 ? <p className="mt-3 text-sm text-muted">Sets you complete this month will show up here.</p> : (
          <ul className="mt-4 space-y-3">{cats.map((c) => (
            <li key={c.category}><div className="flex justify-between text-sm"><span className="font-semibold">{c.category}</span><span className="tabular-nums text-muted">{c.sets} {c.sets === 1 ? 'set' : 'sets'} · {Math.round(c.share * 100)}%</span></div>
              <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-surface2"><div className="h-full rounded-full bg-lime-grad" style={{ width: `${c.share * 100}%` }} /></div></li>))}</ul>)}
      </Card>

      <Card className="p-5">
        <p className="font-bold">Personal bests</p>
        {pbs.length === 0 ? <p className="mt-3 text-sm text-muted">Your best reps and holds appear after you save workouts.</p> : (
          <ul className="mt-3 divide-y divide-surface2">{pbs.map((p) => (
            <li key={p.id} className="flex items-center justify-between py-2.5"><div><p className="font-semibold">{p.name}</p><p className="text-xs text-muted">{new Date(p.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: t.getFullYear() === new Date(p.at).getFullYear() ? undefined : 'numeric' })}</p></div>
              <p className="font-extrabold tabular-nums">{p.value} {p.kind === 'reps' ? 'reps' : 'sec'}</p></li>))}</ul>)}
      </Card>
    </main>
  )
}
