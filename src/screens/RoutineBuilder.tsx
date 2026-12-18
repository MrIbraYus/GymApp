import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Icon } from '../components/ui/Icon'
import { Sheet } from '../components/ui/Sheet'
import { motion } from 'framer-motion'
import { CATEGORY_ICON } from '../components/ExerciseVideo'
import { filterExercises, type Exercise, type RoutineItem } from '../lib/exercises'
import { clampItem, estimateMinutes, itemFor, levelOf, MAX_ITEMS, move, newRoutineId, validateRoutine } from '../lib/planner'
import { useRoutines } from '../lib/useRoutines'
import { usePlans } from '../store/plans'
import { haptic } from '../lib/haptics'

function Stepper({ label, value, step, min, max, unit, onChange }: { label: string; value: number; step: number; min: number; max: number; unit?: string; onChange: (n: number) => void }) {
  const btn = 'touch-target grid h-11 w-11 place-items-center rounded-full bg-surface2 text-lg font-bold disabled:opacity-30'
  return (
    <div className="flex flex-col items-center">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</span>
      <span className="my-0.5 text-lg font-extrabold tabular-nums" aria-live="polite">{value}{unit}</span>
      <div className="flex gap-1.5">
        <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => { haptic(6); onChange(Math.max(min, value - step)) }} className={btn}>−</button>
        <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => { haptic(6); onChange(Math.min(max, value + step)) }} className={btn}>+</button>
      </div>
    </div>
  )
}

export function RoutineBuilder() {
  const { id = 'new' } = useParams(); const nav = useNavigate()
  const { exercises, custom, status } = useRoutines(); const { saveRoutine, deleteRoutine } = usePlans()
  const existing = id === 'new' ? undefined : custom.find((r) => r.id === id)
  if (status === 'loading') return <div className="fixed inset-0 grid place-items-center bg-bg"><div className="h-10 w-10 animate-spin rounded-full border-4 border-surface2 border-t-accent" /></div>
  if (id !== 'new' && !existing) return (
    <div className="fixed inset-0 grid place-items-center bg-bg p-6 text-center"><div><p className="text-lg font-bold">Routine not found</p><Button className="mt-4" onClick={() => nav('/workouts')}>Back to workouts</Button></div></div>)
  return <Editor key={id} id={existing?.id ?? newRoutineId()} isNew={!existing} initial={existing} exercises={exercises} onSave={saveRoutine} onDelete={deleteRoutine} />
}

function Editor({ id, isNew, initial, exercises, onSave, onDelete }: {
  id: string; isNew: boolean; initial?: { name: string; description: string; items: RoutineItem[] }; exercises: Exercise[]
  onSave: (r: { id: string; name: string; level: 'beginner' | 'intermediate' | 'advanced'; description: string; items: RoutineItem[] }) => void; onDelete: (id: string) => void
}) {
  const nav = useNavigate()
  const [name, setName] = useState(initial?.name ?? ''); const [description, setDescription] = useState(initial?.description ?? '')
  const [items, setItems] = useState<RoutineItem[]>(initial?.items ?? [])
  const [picker, setPicker] = useState(false); const [q, setQ] = useState(''); const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false); const [dirty, setDirty] = useState(false); const [confirmLeave, setConfirmLeave] = useState(false)
  const known = useMemo(() => new Set(exercises.map((e) => e.id)), [exercises])
  const byId = (i: string) => exercises.find((e) => e.id === i)
  const edit = (fn: () => void) => { fn(); setDirty(true); setError(null) }
  const update = (n: number, patch: Partial<RoutineItem>) => edit(() => setItems((l) => l.map((x, i) => (i === n ? clampItem({ ...x, ...patch }) : x))))
  const list = useMemo(() => filterExercises(exercises, { q, category: '', difficulty: '', equipment: '' }), [exercises, q])
  const back = () => (dirty ? setConfirmLeave(true) : nav(-1))

  const save = () => {
    const err = validateRoutine(name, items, known); if (err) { setError(err); return }
    onSave({ id, name: name.trim(), level: levelOf(items, exercises), description: description.trim() || 'Custom routine', items })
    haptic(30); nav('/workouts', { replace: true })
  }

  return (
    <main className="mx-auto min-h-full max-w-md bg-hero px-5 pt-safe pb-40">
      <header className="flex items-center gap-3 pb-4 pt-3">
        <button type="button" aria-label="Back" onClick={back} className="touch-target grid h-11 w-11 place-items-center rounded-full bg-surface2"><Icon name="back" /></button>
        <h1 className="text-2xl font-extrabold">{isNew ? 'New routine' : 'Edit routine'}</h1>
      </header>

      <label className="block text-sm font-semibold" htmlFor="rname">Name</label>
      <input id="rname" value={name} maxLength={40} onChange={(e) => edit(() => setName(e.target.value))} placeholder="e.g. Morning strength"
        className="mt-1 w-full rounded-2xl border bg-surface px-4 py-3.5 text-base outline-none focus:border-accent" />
      <label className="mt-4 block text-sm font-semibold" htmlFor="rdesc">Notes <span className="font-normal text-muted">(optional)</span></label>
      <input id="rdesc" value={description} maxLength={90} onChange={(e) => edit(() => setDescription(e.target.value))} placeholder="What is this session for?"
        className="mt-1 w-full rounded-2xl border bg-surface px-4 py-3.5 text-base outline-none focus:border-accent" />

      <div className="mb-2 mt-6 flex items-end justify-between">
        <h2 className="text-lg font-bold">Exercises <span className="text-sm font-normal text-muted">({items.length}/{MAX_ITEMS})</span></h2>
        {items.length > 0 && <p className="text-sm font-semibold text-muted">~{estimateMinutes(items)} min</p>}
      </div>
      {items.length === 0 && <Card className="p-6 text-center text-sm text-muted">No exercises yet. Add some from the library below.</Card>}
      <ul className="space-y-3">
        {items.map((it, n) => { const e = byId(it.exerciseId)!; const timed = it.seconds !== undefined
          return (
            <motion.li key={`${it.exerciseId}-${n}`} layout initial={{ opacity: 0, scale: 0.96, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 380, damping: 32 }}>
              <Card className="p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent-ink"><Icon name={CATEGORY_ICON[e.category] ?? 'dumbbell'} size={20} /></span>
                  <div className="min-w-0 flex-1"><p className="font-bold leading-tight">{n + 1}. {e.name}</p><p className="text-xs capitalize text-muted">{e.category} · {e.difficulty}</p></div>
                  <button type="button" aria-label={`Move ${e.name} up`} disabled={n === 0} onClick={() => edit(() => setItems((l) => move(l, n, n - 1)))} className="touch-target grid h-10 w-9 place-items-center rounded-full text-muted disabled:opacity-20"><Icon name="chevronUp" size={20} /></button>
                  <button type="button" aria-label={`Move ${e.name} down`} disabled={n === items.length - 1} onClick={() => edit(() => setItems((l) => move(l, n, n + 1)))} className="touch-target grid h-10 w-9 place-items-center rounded-full text-muted disabled:opacity-20"><Icon name="chevronDown" size={20} /></button>
                  <button type="button" aria-label={`Remove ${e.name}`} onClick={() => edit(() => setItems((l) => l.filter((_, i) => i !== n)))} className="touch-target grid h-10 w-9 place-items-center rounded-full text-danger"><Icon name="close" size={18} /></button>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1">
                  <Stepper label="Sets" value={it.sets} step={1} min={1} max={10} onChange={(v) => update(n, { sets: v })} />
                  {timed ? <Stepper label="Time" unit="s" value={it.seconds!} step={5} min={5} max={600} onChange={(v) => update(n, { seconds: v })} />
                    : <Stepper label="Reps" value={it.reps ?? 10} step={1} min={1} max={100} onChange={(v) => update(n, { reps: v })} />}
                  <Stepper label="Rest" unit="s" value={it.rest} step={5} min={0} max={300} onChange={(v) => update(n, { rest: v })} />
                </div>
              </Card>
            </motion.li>)})}
      </ul>
      <Button variant="soft" className="mt-4 w-full" disabled={items.length >= MAX_ITEMS} onClick={() => setPicker(true)}>+ Add exercise</Button>
      {error && <p role="alert" className="mt-4 rounded-2xl bg-danger/15 px-4 py-3 text-sm font-semibold text-danger">{error}</p>}
      {!isNew && (confirmDelete
        ? <Card className="mt-6 p-4"><p className="font-bold">Delete this routine?</p><p className="mt-1 text-sm text-muted">It is also removed from your weekly plan. Saved workout history is kept.</p>
          <div className="mt-3 flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setConfirmDelete(false)}>Keep it</Button>
            <Button className="flex-1" onClick={() => { onDelete(id); nav('/workouts', { replace: true }) }}>Delete</Button></div></Card>
        : <Button variant="ghost" className="mt-6 w-full" onClick={() => setConfirmDelete(true)}>Delete routine</Button>)}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-bg/90 px-5 pb-safe pt-3 backdrop-blur">
        <div className="mx-auto max-w-md pb-3"><Button className="w-full" onClick={save}>{isNew ? 'Save routine' : 'Save changes'}</Button></div>
      </div>

      <Sheet open={picker} onClose={() => setPicker(false)} title="Add exercise">
        <label htmlFor="pq" className="sr-only">Search exercises</label>
        <input id="pq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search exercises" className="mb-3 w-full rounded-2xl border bg-surface2 px-4 py-3 text-base outline-none" />
        {list.length === 0 && <p className="py-6 text-center text-sm text-muted">No exercises match.</p>}
        <ul className="space-y-2">{list.map((e) => (
          <li key={e.id}><button type="button" onClick={() => { edit(() => setItems((l) => [...l, itemFor(e)])); setPicker(false); setQ('') }}
            className="touch-target flex w-full items-center gap-3 rounded-2xl bg-surface2 p-3 text-left">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/15 text-accent-ink"><Icon name={CATEGORY_ICON[e.category] ?? 'dumbbell'} size={20} /></span>
            <span className="flex-1"><span className="block font-bold">{e.name}</span><span className="block text-xs capitalize text-muted">{e.category} · {e.difficulty}</span></span>
            <span className="text-accent-ink"><Icon name="plus" /></span></button></li>))}</ul>
      </Sheet>
      <Sheet open={confirmLeave} onClose={() => setConfirmLeave(false)} title="Discard changes?">
        <p className="text-sm text-muted">Your edits to this routine haven't been saved.</p>
        <div className="mt-4 flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setConfirmLeave(false)}>Keep editing</Button><Button className="flex-1" onClick={() => nav(-1)}>Discard</Button></div>
      </Sheet>
    </main>
  )
}
