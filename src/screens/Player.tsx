import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ExerciseVideo } from '../components/ExerciseVideo'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { Burst, CountUp, stagger } from '../components/motion'
import { ProgressRing } from '../components/ui/ProgressRing'
import { haptic } from '../lib/haptics'
import { sfx } from '../lib/sound'
import { targetLabel, type Exercise, type Routine } from '../lib/exercises'
import { useRoutines } from '../lib/useRoutines'
import { initSession, progress, reduce, summarize } from '../lib/workoutSession'
import { useHistory } from '../store/history'
import { newlyUnlocked, totalXp } from '../lib/progress'
import { useSettings } from '../store/settings'

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

export function Player() {
  const { id = '' } = useParams(); const cat = useRoutines(); const nav = useNavigate()
  const routine = useMemo<Routine | undefined>(() => {
    if (id.startsWith('ex:')) {
      const e = cat.exercises.find((x) => x.id === id.slice(3)); if (!e) return undefined
      return { id, name: e.name, level: e.difficulty, description: '', items: [{ exerciseId: e.id, sets: e.defaultSets, reps: e.defaultReps, seconds: e.defaultSeconds, rest: e.restSeconds }] }
    }
    return cat.routines.find((r) => r.id === id)
  }, [id, cat.exercises, cat.routines])
  if (cat.status === 'loading') return <div className="fixed inset-0 grid place-items-center bg-bg"><div className="h-10 w-10 animate-spin rounded-full border-4 border-surface2 border-t-accent" /></div>
  if (!routine || routine.items.some((i) => !cat.exercises.find((e) => e.id === i.exerciseId)))
    return <div className="fixed inset-0 grid place-items-center bg-bg p-6 text-center"><div><p className="text-lg font-bold">Workout not found</p><Button className="mt-4" onClick={() => nav('/workouts')}>Back to workouts</Button></div></div>
  return <PlayerInner routine={routine} exercises={cat.exercises} />
}

function PlayerInner({ routine, exercises }: { routine: Routine; exercises: Exercise[] }) {
  const nav = useNavigate(); const sound = useSettings((s) => s.sound); const addSession = useHistory((s) => s.addSession); const history = useHistory((s) => s.sessions); const weeklyGoal = useSettings((s) => s.profile.workoutDays.length)
  const [s, dispatch] = useReducer(reduce, routine.items, initSession)
  const [started, setStarted] = useState(false)            // timed exercises wait for the user to get into position
  const [reps, setReps] = useState(routine.items[0].reps ?? 0)
  const [confirmEnd, setConfirmEnd] = useState(false); const [showHow, setShowHow] = useState(false)
  const [notes, setNotes] = useState(''); const [saved, setSaved] = useState(false)
  const startedAt = useRef(new Date().toISOString()); const recordId = useRef(crypto.randomUUID())
  const ex = (i: number) => exercises.find((e) => e.id === routine.items[i].exerciseId)!
  const item = routine.items[Math.min(s.index, routine.items.length - 1)]; const exercise = ex(Math.min(s.index, routine.items.length - 1))
  const timed = !!item.seconds

  // clock: wall-clock dt, capped so time spent with the app in the background doesn't count
  useEffect(() => {
    let last = performance.now()
    const t = setInterval(() => {
      const now = performance.now(); const dt = Math.min((now - last) / 1000, 2); last = now
      if (s.phase === 'work' && timed && !started) return
      dispatch({ t: 'TICK', dt })
    }, 250)
    return () => clearInterval(t)
  }, [s.phase, timed, started])
  useEffect(() => { setStarted(false); setReps(item.reps ?? 0) }, [s.index, s.set, item.reps])

  // sounds on transitions (user-togglable)
  const prev = useRef({ phase: s.phase, logs: 0 })
  useEffect(() => {
    const p = prev.current
    if (sound) {
      if (p.phase === 'rest' && s.phase === 'work') sfx.go()
      if (s.log.length > p.logs && s.phase === 'rest') sfx.setDone()
      if (p.phase !== 'summary' && s.phase === 'summary') sfx.finish()
    }
    prev.current = { phase: s.phase, logs: s.log.length }
  }, [s.phase, s.log.length, sound])

  // ticking while a timer runs (rest, or a timed exercise once started); the last 5 seconds switch to countdown beeps
  const left = s.paused || s.phase === 'summary' ? null : s.phase === 'rest' ? s.restLeft : timed && started ? s.workLeft : null
  const whole = left === null ? null : Math.ceil(left)
  const tickRef = useRef<{ kind: string; whole: number | null }>({ kind: '', whole: null })
  useEffect(() => {
    const kind = `${s.phase}-${s.index}-${s.set}`; const p = tickRef.current
    if (sound && whole !== null && whole > 0 && p.kind === kind && p.whole !== null && whole < p.whole) {
      if (whole <= 5) sfx.countdown(whole); else sfx.tick()
    }
    tickRef.current = { kind, whole }
  }, [whole, s.phase, s.index, s.set, sound])

  const next = routine.items[s.index + (s.set >= item.sets ? 1 : 0)]
  const nextEx = next && exercises.find((e) => e.id === next.exerciseId)
  const pct = progress(s)

  if (s.phase === 'summary') {
    const sum = summarize(s); const empty = sum.sets === 0
    const prior = history.filter((x) => x.id !== recordId.current)
    const cand = { id: recordId.current, routineId: routine.id, routineName: routine.name, startedAt: startedAt.current, durationSec: sum.durationSec, sets: s.log, notes }
    const xpGain = empty ? 0 : totalXp([...prior, cand]) - totalXp(prior)
    const unlocked = saved ? newlyUnlocked(prior, [...prior, cand], new Date(), Math.max(1, weeklyGoal)) : []
    return (
      <main className="fixed inset-0 z-50 overflow-y-auto bg-bg bg-hero px-5 pb-safe pt-safe">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mx-auto max-w-md py-6">
          <div className="relative mx-auto h-20 w-20">{!empty && <Burst />}<motion.div initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 14 }} className="grid h-20 w-20 place-items-center rounded-full bg-lime-grad text-on-accent shadow-glow"><Icon name="check" size={40} strokeWidth={2.5} /></motion.div></div>
          <h1 className="mt-5 text-center text-3xl font-extrabold">{empty ? 'Session ended' : 'Nice work!'}</h1>
          <p className="mt-1 text-center text-muted">{routine.name}</p>
          <div className="mt-6 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-card border bg-surface p-4"><p className="text-2xl font-extrabold tabular-nums">{mmss(sum.durationSec)}</p><p className="text-xs font-semibold text-muted">Time</p></div>
            <div className="rounded-card border bg-surface p-4"><p className="text-2xl font-extrabold"><CountUp value={sum.exercises} /></p><p className="text-xs font-semibold text-muted">Exercises</p></div>
            <div className="rounded-card border bg-surface p-4"><p className="text-2xl font-extrabold"><CountUp value={sum.sets} /></p><p className="text-xs font-semibold text-muted">Sets</p></div>
          </div>
          {s.skipped.length > 0 && <p className="mt-3 text-center text-sm text-muted">Skipped: {s.skipped.map((id) => exercises.find((e) => e.id === id)?.name).join(', ')}</p>}
          <label className="mt-6 block text-sm font-bold text-muted" htmlFor="notes">Private notes (optional)</label>
          <textarea id="notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={saved} placeholder="How did it feel?"
            className="mt-2 w-full rounded-card border bg-surface p-4 outline-none focus:border-accent" />
          {!empty && <p className="mt-4 text-center text-sm font-bold text-accent-ink">{saved ? `+${xpGain} XP earned` : xpGain > 0 ? `Save to earn +${xpGain} XP` : 'Daily XP limit reached – the workout still counts for your streak'}</p>}
          {unlocked.map((a, i) => <motion.div key={a.id} initial={{ opacity: 0, y: 14, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15 + stagger(i, 0.1), type: 'spring', stiffness: 260, damping: 22 }} className="mt-3 flex items-center gap-3 rounded-card border border-accent bg-accent/10 p-3"><span className="grid h-10 w-10 place-items-center rounded-2xl bg-lime-grad text-on-accent"><Icon name={a.icon} size={20} /></span><div><p className="text-xs font-bold uppercase tracking-wider text-accent-ink">Achievement unlocked</p><p className="font-bold">{a.name}</p></div></motion.div>)}
          <p className="mt-4 text-center text-sm text-muted">Great job getting it done. Rest well – recovery is part of progress.</p>
          {saved ? <Button className="mt-5 w-full" onClick={() => nav('/', { replace: true })}>Done</Button> : (
            <div className="mt-5 flex flex-col gap-2">
              <Button disabled={empty} onClick={() => { addSession(cand); setSaved(true); haptic(30) }}>Save workout</Button>
              <Button variant="ghost" onClick={() => nav('/workouts', { replace: true })}>Discard</Button>
            </div>)}
          {empty && <p className="mt-2 text-center text-xs text-muted">No sets were completed, so there's nothing to save.</p>}
        </motion.div>
      </main>)
  }

  return (
    <main className="fixed inset-0 z-50 flex flex-col bg-bg bg-hero pt-safe pb-safe">
      {/* top bar */}
      <header className="px-5 pt-2">
        <div className="flex items-center justify-between">
          <button aria-label="End workout" onClick={() => setConfirmEnd(true)} className="touch-target -ml-2 grid place-items-center text-muted"><Icon name="plus" className="rotate-45" /></button>
          <div className="text-center"><p className="text-xs font-bold uppercase tracking-widest text-accent-ink">Exercise {s.index + 1} of {routine.items.length}</p>
            <p className="text-sm font-semibold text-muted">{mmss(s.elapsed)}</p></div>
          <button aria-label={s.paused ? 'Resume' : 'Pause'} onClick={() => dispatch({ t: s.paused ? 'RESUME' : 'PAUSE' })} className="touch-target -mr-2 grid place-items-center">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">{s.paused ? <path d="M8 5v14l11-7z" /> : <path d="M7 5h4v14H7zM13 5h4v14h-4z" />}</svg></button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-pill bg-surface2" role="progressbar" aria-label="Workout progress" aria-valuenow={Math.round(pct * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-lime-grad transition-[width] duration-500" style={{ width: `${pct * 100}%` }} /></div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-4 pt-3">
        <div className="mx-auto max-w-md">
          <ExerciseVideo compact exercise={exercise} className="mx-auto max-h-[42vh] w-full rounded-card border shadow-card" />
          <div className="mt-4 flex items-start justify-between gap-3">
            <div><h1 className="text-2xl font-extrabold leading-tight">{exercise.name}</h1><p className="text-sm text-muted">{exercise.muscles.slice(0, 3).join(' · ')}</p></div>
            <span className="shrink-0 rounded-pill bg-accent/15 px-3 py-1.5 text-sm font-bold text-accent-ink">{targetLabel(item)}</span>
          </div>
          <div className="mt-3 flex items-center gap-2" aria-label={`Set ${s.set} of ${item.sets}`}>
            {Array.from({ length: item.sets }, (_, i) => <span key={i} className={`h-2.5 flex-1 rounded-pill ${i + 1 < s.set ? 'bg-accent' : i + 1 === s.set ? 'bg-accent/50' : 'bg-surface2'}`} />)}
            <span className="pl-1 text-sm font-bold">Set {s.set}/{item.sets}</span></div>
          <p className="mt-4 text-[15px]">{exercise.movement}</p>
          <button onClick={() => setShowHow(!showHow)} aria-expanded={showHow} className="touch-target mt-1 text-sm font-bold text-accent-ink">{showHow ? 'Hide' : 'Show'} instructions & safety</button>
          {showHow && <div className="mt-2 rounded-card border bg-surface p-4 text-sm">
            <ol className="list-decimal space-y-1 pl-5">{exercise.instructions.map((i) => <li key={i}>{i}</li>)}</ol>
            <p className="mt-3 font-bold text-warn">Safety</p><ul className="list-disc space-y-1 pl-5">{exercise.safety.map((i) => <li key={i}>{i}</li>)}</ul></div>}
        </div>
      </div>

      {/* action area */}
      <footer className="border-t bg-surface/80 px-5 pb-2 pt-3 backdrop-blur-xl">
        <div className="mx-auto max-w-md">
          {timed ? (
            <div className="flex items-center gap-4">
              <ProgressRing value={started ? 1 - s.workLeft / item.seconds! : 0} size={84} stroke={8}><span className="text-lg font-extrabold">{Math.ceil(started ? s.workLeft : item.seconds!)}</span></ProgressRing>
              {started ? <Button variant="soft" className="flex-1" onClick={() => dispatch({ t: 'COMPLETE_SET' })}>Done early</Button>
                : <Button className="flex-1" onClick={() => { sfx.unlock(); setStarted(true) }}>Start {item.seconds}s</Button>}
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="flex items-center rounded-pill bg-surface2" role="group" aria-label="Reps completed">
                <button aria-label="Fewer reps" onClick={() => setReps(Math.max(0, reps - 1))} className="touch-target w-11 text-xl font-bold">−</button>
                <span className="w-10 text-center text-lg font-extrabold" aria-live="polite">{reps}</span>
                <button aria-label="More reps" onClick={() => setReps(reps + 1)} className="touch-target w-11 text-xl font-bold">+</button></div>
              <Button className="flex-1" onClick={() => { sfx.unlock(); dispatch({ t: 'COMPLETE_SET', reps }) }}>Complete set</Button>
            </div>)}
          <div className="mt-2 flex items-center justify-between">
            <button onClick={() => dispatch({ t: 'GOTO', index: s.index - 1 })} disabled={s.index === 0} className="touch-target flex items-center gap-1 px-3 text-sm font-bold text-muted disabled:opacity-30"><Icon name="chevronLeft" size={16} />Previous</button>
            <button onClick={() => dispatch({ t: 'RESTART_EXERCISE' })} className="touch-target px-3 text-sm font-bold text-muted">Restart</button>
            <button onClick={() => dispatch({ t: 'SKIP_EXERCISE' })} className="touch-target px-3 text-sm font-bold text-muted">Skip</button>
            <button onClick={() => dispatch({ t: 'GOTO', index: s.index + 1 })} disabled={s.index >= routine.items.length - 1} className="touch-target flex items-center gap-1 px-3 text-sm font-bold text-muted disabled:opacity-30">Next<Icon name="chevronRight" size={16} /></button>
          </div>
        </div>
      </footer>

      {/* rest overlay */}
      <AnimatePresence>
        {s.phase === 'rest' && !s.paused && (
          <motion.div key="rest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-10 flex flex-col items-center overflow-y-auto bg-bg/95 px-5 pt-safe backdrop-blur-xl">
            <p className="mt-10 text-xs font-bold uppercase tracking-widest text-accent-ink">Rest</p>
            <div className="mt-4"><ProgressRing value={s.restLeft / Math.max(item.rest, s.restLeft)} size={190} stroke={12}><span className="text-5xl font-extrabold tabular-nums">{Math.ceil(s.restLeft)}</span></ProgressRing></div>
            <p className="mt-4 max-w-xs text-center text-sm text-muted">Breathe slowly. Shake out your arms and legs. Drink some water if you need it.</p>
            <div className="mt-5 flex gap-3"><Button variant="soft" onClick={() => dispatch({ t: 'ADD_REST', sec: 15 })}>+15s</Button><Button onClick={() => dispatch({ t: 'SKIP_REST' })}>Skip rest</Button></div>
            {nextEx && <div className="mt-8 w-full max-w-md rounded-card border bg-surface p-3"><p className="mb-2 px-1 text-xs font-bold uppercase tracking-widest text-muted">Up next · {next === item ? `set ${s.set + 1}` : 'new exercise'}</p>
              <div className="flex items-center gap-3"><ExerciseVideo compact exercise={nextEx} className="h-24 w-20 shrink-0 rounded-2xl" /><div><p className="font-bold">{nextEx.name}</p><p className="text-sm text-muted">{targetLabel(next)}</p></div></div></div>}
          </motion.div>)}
        {s.paused && (
          <motion.div key="paused" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-20 grid place-items-center bg-bg/90 backdrop-blur-md">
            <div className="text-center"><p className="text-2xl font-extrabold">Paused</p><p className="mt-1 text-muted">Timer stopped at {mmss(s.elapsed)}</p>
              <Button className="mt-5" onClick={() => dispatch({ t: 'RESUME' })}>Resume</Button></div></motion.div>)}
        {confirmEnd && (
          <motion.div key="end" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-30 grid place-items-center bg-black/60 p-6" role="dialog" aria-modal="true" aria-label="End workout?">
            <div className="w-full max-w-sm rounded-card bg-surface p-6 text-center shadow-card"><p className="text-xl font-extrabold">End this workout?</p>
              <p className="mt-1 text-sm text-muted">You'll see a summary and can choose whether to save it.</p>
              <div className="mt-5 flex gap-3"><Button variant="soft" className="flex-1" onClick={() => setConfirmEnd(false)}>Keep going</Button><Button className="flex-1" onClick={() => { setConfirmEnd(false); dispatch({ t: 'END' }) }}>End</Button></div></div></motion.div>)}
      </AnimatePresence>
    </main>
  )
}
