import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Icon } from '../components/ui/Icon'
import { Sheet } from '../components/ui/Sheet'
import { dateForWeekday, dayStatus, estimateMinutes, MAX_PER_DAY, plannedDays, sameDay, WEEKDAYS, WEEKDAYS_LONG, WEEK_ORDER, weekStart, weekSummary } from '../lib/planner'
import { useRoutines } from '../lib/useRoutines'
import { useHistory } from '../store/history'
import { usePlans } from '../store/plans'
import { AnimatePresence, motion } from 'framer-motion'
import { Screen } from './Screen'

export function Planner() {
  const nav = useNavigate(); const { routines, status } = useRoutines()
  const { plan, assign, unassign, clearPlan } = usePlans(); const sessions = useHistory((s) => s.sessions)
  const today = new Date(); const start = useMemo(() => weekStart(today), [today.toDateString()]) // eslint-disable-line react-hooks/exhaustive-deps
  const [sel, setSel] = useState(today.getDay()); const [adding, setAdding] = useState(false); const [confirmClear, setConfirmClear] = useState(false)
  const date = dateForWeekday(start, sel); const isToday = sameDay(date, today)
  const entries = dayStatus(plan, date, sessions); const { planned, done } = weekSummary(plan, start, sessions)
  const find = (id: string) => routines.find((r) => r.id === id)
  const dayEntries = (plan[sel] ?? [])
  const empty = plannedDays(plan).length === 0

  return (
    <Screen title="Weekly plan" subtitle={planned ? `${done} of ${planned} planned workouts done this week` : 'Choose which days you train'}>
      <div className="grid grid-cols-7 gap-1.5" role="tablist" aria-label="Days of the week">
        {WEEK_ORDER.map((w) => {
          const d = dateForWeekday(start, w); const st = dayStatus(plan, d, sessions); const has = st.length > 0; const all = has && st.every((x) => x.done)
          return (
            <button key={w} type="button" role="tab" aria-selected={sel === w} onClick={() => setSel(w)}
              className={`touch-target flex flex-col items-center gap-1 rounded-2xl border py-2 text-xs font-semibold ${sel === w ? 'border-accent bg-accent/15' : 'bg-surface'}`}>
              <span className="text-muted">{WEEKDAYS[w]}</span>
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${all ? 'bg-lime-grad text-on-accent' : has ? 'bg-surface2' : 'text-muted'} ${sameDay(d, today) ? 'ring-2 ring-ink/50' : ''}`}>
                {all ? <Icon name="check" size={16} /> : d.getDate()}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${has && !all ? 'bg-accent' : 'bg-transparent'}`} />
              <span className="sr-only">{has ? `, ${st.length} planned` : ', rest day'}</span>
            </button>)})}
      </div>

      <div className="mb-3 mt-6 flex items-end justify-between">
        <h2 className="text-lg font-bold">{WEEKDAYS_LONG[sel]}{isToday && <span className="ml-2 rounded-pill bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent-ink">Today</span>}</h2>
        <span className="text-sm text-muted">{date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
      </div>

      {status === 'loading' && <div className="h-28 animate-pulse rounded-card bg-surface2" />}
      {status !== 'loading' && dayEntries.length === 0 && (
        <Card className="p-6 text-center"><p className="font-bold">Rest day</p><p className="mt-1 text-sm text-muted">Recovery is part of training. Add a workout if you'd like to train.</p></Card>)}
      <ul className="space-y-3">
        <AnimatePresence initial={false} mode="popLayout">
        {entries.map(({ routineId, done: isDone }) => { const r = find(routineId)
          return (
            <motion.li key={`${sel}-${routineId}`} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.28 }}>
              <Card className="p-4">
                {r ? <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0"><p className="font-extrabold">{r.name}</p><p className="text-xs text-muted">{r.items.length} exercises · ~{estimateMinutes(r.items)} min · <span className="capitalize">{r.level}</span></p></div>
                    {isDone && <span className="shrink-0 rounded-pill bg-accent/15 px-3 py-1 text-xs font-bold text-accent-ink"><span className="inline-flex items-center gap-1"><Icon name="check" size={14} strokeWidth={2.6} />Done</span></span>}
                  </div>
                  <div className="mt-3 flex gap-2">
                    {isToday && !isDone && <Button className="flex-1" onClick={() => nav(`/play/${r.id}`)}>Start</Button>}
                    {(!isToday || isDone) && <Button variant="soft" className="flex-1" onClick={() => nav(`/play/${r.id}`)}>{isDone ? 'Do it again' : 'Preview & start'}</Button>}
                    <Button variant="soft" aria-label={`Remove ${r.name} from ${WEEKDAYS_LONG[sel]}`} onClick={() => unassign(sel, routineId)}>Remove</Button>
                  </div></>
                  : <div className="flex items-center justify-between"><p className="text-sm text-muted">This routine is no longer available.</p><Button variant="soft" onClick={() => unassign(sel, routineId)}>Remove</Button></div>}
              </Card>
            </motion.li>)})}
        </AnimatePresence>
      </ul>
      <Button variant={dayEntries.length ? 'soft' : 'primary'} className="mt-4 w-full" disabled={dayEntries.length >= MAX_PER_DAY} onClick={() => setAdding(true)}>
        {dayEntries.length >= MAX_PER_DAY ? `Up to ${MAX_PER_DAY} workouts a day` : '+ Add workout'}</Button>

      <div className="mt-8 grid grid-cols-2 gap-3">
        <Button variant="soft" onClick={() => nav('/builder/new')}>Create routine</Button>
        <Button variant="soft" disabled={empty} onClick={() => setConfirmClear(true)}>Clear week</Button>
      </div>
      <p className="mt-4 text-center text-xs text-muted">The plan repeats every week. Aim for rest days between harder sessions; listen to your body and adjust anytime.</p>

      <Sheet open={adding} onClose={() => setAdding(false)} title={`Add to ${WEEKDAYS_LONG[sel]}`}>
        <ul className="space-y-2">{routines.map((r) => { const there = dayEntries.includes(r.id)
          return (
            <li key={r.id}><button type="button" disabled={there} onClick={() => { assign(sel, r.id); setAdding(false) }}
              className="touch-target flex w-full items-center gap-3 rounded-2xl bg-surface2 p-3 text-left disabled:opacity-40">
              <span className="flex-1"><span className="block font-bold">{r.name}{r.id.startsWith('my-') && <span className="ml-2 text-xs font-semibold text-accent-ink">Mine</span>}</span>
                <span className="block text-xs text-muted">{r.items.length} exercises · ~{estimateMinutes(r.items)} min · <span className="capitalize">{r.level}</span></span></span>
              {there ? <span className="text-xs font-semibold text-muted">Added</span> : <span className="text-accent-ink"><Icon name="plus" /></span>}</button></li>)})}</ul>
      </Sheet>
      <Sheet open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear the whole week?">
        <p className="text-sm text-muted">This removes every planned workout. Your routines and workout history are kept.</p>
        <div className="mt-4 flex gap-2"><Button variant="soft" className="flex-1" onClick={() => setConfirmClear(false)}>Cancel</Button><Button className="flex-1" onClick={() => { clearPlan(); setConfirmClear(false) }}>Clear</Button></div>
      </Sheet>
    </Screen>
  )
}
