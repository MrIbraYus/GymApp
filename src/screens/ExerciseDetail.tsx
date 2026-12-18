import { Link, useNavigate, useParams } from 'react-router-dom'
import { ExerciseVideo } from '../components/ExerciseVideo'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { useCatalogue } from '../lib/exercises'
import { useHistory } from '../store/history'

import { Reveal } from '../components/motion'
const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Reveal className="mb-5" y={14}><section><h2 className="mb-2 text-sm font-bold uppercase tracking-widest text-accent-ink">{title}</h2>{children}</section></Reveal>)

export function ExerciseDetail() {
  const { id } = useParams(); const nav = useNavigate()
  const cat = useCatalogue(); const { favourites, toggleFavourite, sessions } = useHistory()
  const e = cat.exercises.find((x) => x.id === id)
  if (cat.status === 'loading') return <div className="mx-auto max-w-md p-5 pt-safe"><div className="aspect-[4/5] animate-pulse rounded-card bg-surface2" /></div>
  if (!e) return <div className="mx-auto max-w-md p-6 pt-safe text-center"><p className="font-bold">Exercise not found</p><Link to="/discover" className="mt-3 inline-block text-accent-ink">Back to library</Link></div>
  const times = sessions.filter((s) => s.sets.some((l) => l.exerciseId === e.id))
  const isFav = favourites.includes(e.id)
  return (
    <main className="mx-auto min-h-full max-w-md px-5 pb-32 pt-safe">
      <div className="flex items-center justify-between py-3">
        <button aria-label="Back" onClick={() => nav(-1)} className="touch-target -ml-2 grid place-items-center"><Icon name="back" /></button>
        <button aria-label={isFav ? 'Remove from saved' : 'Save exercise'} aria-pressed={isFav} onClick={() => toggleFavourite(e.id)}
          className={`touch-target grid place-items-center ${isFav ? 'text-accent-ink' : 'text-muted'}`}><Icon name="heart" fill={isFav ? 'currentColor' : 'none'} /></button>
      </div>
      <ExerciseVideo exercise={e} className="aspect-[4/5] rounded-card border shadow-card" />
      <h1 className="mt-4 text-3xl font-extrabold leading-tight">{e.name}</h1>
      <div className="mt-2 flex flex-wrap gap-2 text-xs font-bold">
        {[e.category, e.difficulty, e.type === 'reps' ? `${e.defaultSets} × ${e.defaultReps} reps` : `${e.defaultSets} × ${e.defaultSeconds}s`].map((t) => <span key={t} className="rounded-pill bg-surface2 px-3 py-1 capitalize">{t}</span>)}
      </div>
      <p className="mb-5 mt-3 text-muted">{e.summary}</p>
      <Section title="Starting position"><p>{e.startPosition}</p></Section>
      <Section title="Movement"><p>{e.movement}</p></Section>
      <Section title="Finishing position"><p>{e.finishPosition}</p></Section>
      <Section title="How to"><ol className="list-decimal space-y-1.5 pl-5">{e.instructions.map((i) => <li key={i}>{i}</li>)}</ol></Section>
      <Section title="Muscles worked"><div className="flex flex-wrap gap-2">{e.muscles.map((m) => <span key={m} className="rounded-pill border px-3 py-1 text-sm font-semibold">{m}</span>)}</div></Section>
      <Section title="Equipment"><p>{e.equipment.join(', ')}</p></Section>
      <div className="mb-5 rounded-card border border-warn/40 bg-warn/10 p-4"><h2 className="mb-1 text-sm font-bold uppercase tracking-widest text-warn">Safety</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">{e.safety.map((s) => <li key={s}>{s}</li>)}</ul></div>
      <Section title="Beginner-friendly options"><ul className="list-disc space-y-1 pl-5">{e.modifications.map((s) => <li key={s}>{s}</li>)}</ul></Section>
      <Section title="Your history"><p className="text-muted">{times.length ? `Done in ${times.length} workout${times.length > 1 ? 's' : ''} · last on ${new Date(times[0].startedAt).toLocaleDateString()}` : 'Not in a saved workout yet.'}</p></Section>
      <Button className="w-full" onClick={() => nav(`/play/ex:${e.id}`)}>Start this exercise</Button>
      <p className="mt-3 text-center text-xs text-muted">If anything hurts, stop. Check with a health professional if you have a medical condition.</p>
    </main>
  )
}
