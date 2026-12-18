import { useMemo, useState } from 'react'
import { BackHeader } from '../components/BackHeader'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Segmented } from '../components/ui/Segmented'
import { categoryBreakdown, periodRange, reportText, summarizeRange, topExercises } from '../lib/analytics'
import { useCatalogue } from '../lib/exercises'
import { CountUp, Reveal, stagger } from '../components/motion'
import { Icon } from '../components/ui/Icon'
import { useHistory } from '../store/history'

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString(undefined, o)

export function Report() {
  const sessions = useHistory((s) => s.sessions); const { exercises } = useCatalogue()
  const [kind, setKind] = useState<'week' | 'month'>('week'); const [offset, setOffset] = useState(0); const [note, setNote] = useState<string | null>(null)
  const { from, to } = useMemo(() => periodRange(kind, new Date(), offset), [kind, offset])
  const prev = useMemo(() => periodRange(kind, new Date(), offset + 1), [kind, offset])
  const s = useMemo(() => summarizeRange(sessions, from, to), [sessions, from, to]); const p = useMemo(() => summarizeRange(sessions, prev.from, prev.to), [sessions, prev])
  const top = useMemo(() => topExercises(sessions, exercises, from, to), [sessions, exercises, from, to])
  const cats = useMemo(() => categoryBreakdown(sessions, exercises, from, to), [sessions, exercises, from, to])
  const last = new Date(to.getFullYear(), to.getMonth(), to.getDate() - 1)
  const label = kind === 'week' ? `${fmt(from, { month: 'short', day: 'numeric' })} – ${fmt(last, { month: 'short', day: 'numeric' })}` : fmt(from, { month: 'long', year: 'numeric' })
  const text = reportText(`${kind === 'week' ? 'Week' : 'Month'} of ${label}`, s, top)
  const diff = (a: number, b: number) => (b === 0 ? null : a - b)

  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ text }); setNote(null) }
      else { await navigator.clipboard.writeText(text); setNote('Copied to clipboard.') }
    } catch (e) { if ((e as Error).name !== 'AbortError') setNote('Sharing is not available on this device.') }
  }
  const stats: [string, number, number][] = [['Workouts', s.workouts, p.workouts], ['Minutes', s.minutes, p.minutes], ['Sets', s.sets, p.sets], ['Active days', s.activeDays, p.activeDays]]

  return (
    <main className="mx-auto min-h-full max-w-md bg-hero px-5 pt-safe pb-32">
      <BackHeader title="Your report" subtitle="Weekly and monthly recap" />
      <Segmented label="Period" value={kind} onChange={(k) => { setKind(k); setOffset(0); setNote(null) }} options={[{ id: 'week', label: 'Week' }, { id: 'month', label: 'Month' }]} />
      <div className="my-4 flex items-center justify-between">
        <button type="button" aria-label={`Previous ${kind}`} onClick={() => setOffset(offset + 1)} className="touch-target grid h-11 w-11 place-items-center rounded-full bg-surface2"><Icon name="chevronLeft" size={20} /></button>
        <p className="font-bold" aria-live="polite">{label}</p>
        <button type="button" aria-label={`Next ${kind}`} disabled={offset === 0} onClick={() => setOffset(offset - 1)} className="touch-target grid h-11 w-11 place-items-center rounded-full bg-surface2 disabled:opacity-30"><Icon name="chevronRight" size={20} /></button>
      </div>

      {s.workouts === 0 ? (
        <Card className="p-6 text-center"><p className="font-bold">A rest {kind === 'week' ? 'week' : 'month'}</p><p className="mt-1 text-sm text-muted">No workouts saved in this period. That's okay: pick up whenever you're ready.</p></Card>
      ) : (<>
        <div className="grid grid-cols-2 gap-3">
          {stats.map(([k, v, before], i) => { const d = diff(v, before)
            return (<Reveal key={k} delay={stagger(i, 0.06)}><Card className="p-4"><p className="text-3xl font-extrabold"><CountUp value={v} /></p><p className="text-sm font-semibold">{k}</p>
              <p className="mt-0.5 text-xs text-muted">{d === null ? 'First period with data' : d === 0 ? 'Same as the previous period' : `${d > 0 ? '+' : ''}${d} vs previous period`}</p></Card></Reveal>) })}
        </div>
        {top.length > 0 && <Card className="mt-3 p-5"><p className="font-bold">Most done</p><ol className="mt-2 space-y-1">{top.map((t, i) => <li key={t.id} className="flex justify-between text-sm"><span>{i + 1}. {t.name}</span><span className="tabular-nums text-muted">{t.sets} sets</span></li>)}</ol></Card>}
        {cats.length > 0 && <Card className="mt-3 p-5"><p className="font-bold">Focus</p><p className="mt-1 text-sm text-muted">{cats.slice(0, 3).map((c) => `${c.category} ${Math.round(c.share * 100)}%`).join(' · ')}</p></Card>}
      </>)}

      <Button variant="soft" className="mt-5 w-full" onClick={() => void share()}>Share summary</Button>
      {note && <p role="status" className="mt-2 text-center text-sm text-muted">{note}</p>}
      <p className="mt-4 text-center text-xs text-muted">Reports are built from workouts saved on this device.</p>
    </main>
  )
}
