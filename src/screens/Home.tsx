import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Icon } from '../components/ui/Icon'
import { useState } from 'react'
import { CoachImage } from '../components/ui/CoachImage'
import { useSettings } from '../store/settings'
import { useRoutines } from '../lib/useRoutines'
import { dayStatus, plannedDays } from '../lib/planner'
import { dayKey, dayStreaks, levelInfo, totalXp } from '../lib/progress'
import { useHistory } from '../store/history'
import { usePlans } from '../store/plans'
import { Screen } from './Screen'
import { motion } from 'framer-motion'
import { CountUp, Reveal, stagger } from '../components/motion'
import { dayKeyOf, reminderDue } from '../lib/reminder'
import { dateForWeekday, WEEKDAYS, WEEK_ORDER, weekStart } from '../lib/planner'

const DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const isTrainingToday = (d: number[]) => d.includes(new Date().getDay())
function greeting(h: number) { return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }

export function Home() {
  const { profile } = useSettings(); const nav = useNavigate()
  const { plan } = usePlans(); const sessions = useHistory((s) => s.sessions); const { routines } = useRoutines()
  const rec = profile.level === 'beginner' ? 'beginner-full-body' : isTrainingToday(profile.workoutDays) ? 'legs-and-core' : 'mobility-reset'
  const now = new Date()
  const today = now.getDay()
  const hasPlan = plannedDays(plan).length > 0
  const todays = dayStatus(plan, now, sessions).map((e) => ({ ...e, r: routines.find((x) => x.id === e.routineId) })).filter((e) => e.r)
  const ds = dayStreaks(sessions, now); const lv = levelInfo(totalXp(sessions))
  const nextUp = todays.find((e) => !e.done)
  const isTraining = hasPlan ? todays.length > 0 : profile.workoutDays.includes(today)
  const next = [1, 2, 3, 4, 5, 6, 7].map((n) => (today + n) % 7).find((d) => (hasPlan ? (plan[d]?.length ?? 0) > 0 : profile.workoutDays.includes(d)))
  const [dismissed, setDismissed] = useState(() => localStorage.getItem('fitr-reminder-dismissed'))
  const doneToday = hasPlan ? todays.length > 0 && !nextUp : sessions.some((x) => x.sets.length && dayKey(new Date(x.startedAt)) === dayKey(now))
  const showReminder = reminderDue({ ...profile.reminder, isTraining, doneToday, dismissedOn: dismissed, now })
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const weekStartDate = weekStart(now)
  const dayState = (w: number) => {
    const d = dateForWeekday(weekStartDate, w); const st = dayStatus(plan, d, sessions)
    const planned = hasPlan ? (plan[w]?.length ?? 0) > 0 : profile.workoutDays.includes(w)
    return { planned, done: st.length > 0 && st.every((x) => x.done) || sessions.some((x) => x.sets.length && dayKey(new Date(x.startedAt)) === dayKey(d)), date: d }
  }
  return (
    <Screen title={`${greeting(now.getHours())}${profile.name ? ', ' + profile.name : ''}`} subtitle={date}>
      {showReminder && (
        <Reveal>
          <Card className="mb-4 flex items-center gap-3 p-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent/20 text-accent-ink"><Icon name="bell" size={20} /></span>
            <p className="flex-1 text-sm font-semibold">It's your workout time. Whenever you're ready.</p>
            <button type="button" aria-label="Dismiss reminder" className="touch-target grid h-10 w-10 place-items-center rounded-full text-muted"
              onClick={() => { const k = dayKeyOf(now); localStorage.setItem('fitr-reminder-dismissed', k); setDismissed(k) }}><Icon name="close" size={18} /></button>
          </Card>
        </Reveal>
      )}
      <Reveal>
        <Card className="mb-4 overflow-hidden bg-forest/60 p-5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-ink">Today</p>
          <h2 className="mt-1 text-2xl font-extrabold">{isTraining ? 'Training day' : 'Recovery day'}</h2>
          <p className="mt-1 text-muted">{hasPlan && isTraining ? (nextUp ? `Planned: ${nextUp.r!.name}` : 'All of today\'s planned workouts are done. Nice work!')
            : isTraining ? 'Your recommended session is ready whenever you are.'
            : 'Rest is part of the plan. Light walking or stretching is plenty.'}</p>
          {next !== undefined && !isTraining && <p className="mt-3 text-sm font-semibold">Next training day: {DAY[next]}</p>}
          {hasPlan && isTraining && !nextUp ? <Button variant="soft" className="mt-4 w-full" onClick={() => nav('/planner')}>View weekly plan</Button>
            : <Button className="mt-4 w-full" onClick={() => nav(`/play/${hasPlan && nextUp ? nextUp.routineId : isTraining ? rec : 'mobility-reset'}`)}>{hasPlan && nextUp ? 'Start planned workout' : isTraining ? 'Quick start workout' : 'Gentle mobility session (optional)'}</Button>}
        </Card>
      </Reveal>
      <Reveal delay={0.05}>
        <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => nav('/progress')} className="touch-target mb-4 flex w-full items-center justify-around rounded-card border bg-surface p-4 text-left shadow-card" aria-label={`${ds.current} day streak, Level ${lv.level}. Open progress`}>
          <span className="flex items-center gap-2"><motion.span className="text-accent-ink" animate={ds.current > 0 ? { scale: [1, 1.14, 1] } : undefined} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}><Icon name="flame" /></motion.span>
            <span><b className="text-xl"><CountUp value={ds.current} /></b> <span className="text-sm text-muted">day streak</span></span></span>
          <span className="flex items-center gap-2"><span className="text-accent-ink"><Icon name="bolt" /></span><span><span className="text-sm text-muted">Level</span> <b className="text-xl"><CountUp value={lv.level} /></b></span></span>
        </motion.button>
      </Reveal>
      <Reveal delay={0.08}>
        <Card className="mb-4 flex items-end gap-2 overflow-hidden pl-5 pt-5">
          <div className="flex-1 self-center pb-5">
            <p className="text-xs font-bold uppercase tracking-widest text-accent-ink">Coach Aibee</p>
            <p className="mt-2 text-lg font-bold">{isTraining ? "Let's make today count – at your pace." : 'Enjoy the rest day. Recovery is progress.'}</p>
          </div>
          <CoachImage variant="bust" height={132} className="shrink-0 pr-2" />
        </Card>
      </Reveal>
      <Reveal delay={0.1}>
        <Card className="p-5">
          <div className="flex items-center gap-3"><span className="text-accent-ink"><Icon name="calendar" /></span><p className="flex-1 font-bold">Your week</p><button type="button" onClick={() => nav('/planner')} className="touch-target -mr-2 px-2 text-sm font-semibold text-accent-ink">Edit plan</button></div>
          <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs font-semibold">
            {WEEK_ORDER.map((w, i) => { const st = dayState(w)
              return (
                <div key={w} className="flex flex-col items-center gap-1.5">
                  <span className="text-muted">{WEEKDAYS[w][0]}</span>
                  <motion.span initial={{ scale: 0.6, opacity: 0 }} whileInView={{ scale: 1, opacity: 1 }} viewport={{ once: true }} transition={{ type: 'spring', stiffness: 380, damping: 22, delay: stagger(i, 0.05) }}
                    className={`grid h-9 w-9 place-items-center rounded-full ${st.done ? 'bg-lime-grad text-on-accent' : st.planned ? 'bg-accent/20 text-accent-ink' : 'bg-surface2 text-muted'} ${w === today ? 'ring-2 ring-ink/60 ring-offset-2 ring-offset-surface' : ''}`}
                    role="img" aria-label={`${WEEKDAYS[w]}: ${st.done ? 'done' : st.planned ? 'planned' : 'rest'}`}>
                    {st.done ? <Icon name="check" size={16} strokeWidth={2.6} /> : st.planned ? <Icon name="dumbbell" size={16} /> : '·'}
                  </motion.span>
                </div>) })}
          </div>
        </Card>
      </Reveal>
    </Screen>
  )
}
