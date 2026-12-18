import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Icon } from '../components/ui/Icon'
import { CoachImage } from '../components/ui/CoachImage'
import { useSettings } from '../store/settings'
import { useRoutines } from '../lib/useRoutines'
import { dayStatus, plannedDays } from '../lib/planner'
import { dayStreaks, levelInfo, totalXp } from '../lib/progress'
import { useHistory } from '../store/history'
import { usePlans } from '../store/plans'
import { Screen } from './Screen'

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
  const date = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  return (
    <Screen title={`${greeting(now.getHours())}${profile.name ? ', ' + profile.name : ''} 👋`} subtitle={date}>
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
      <button type="button" onClick={() => nav('/progress')} className="touch-target mb-4 flex w-full items-center justify-around rounded-card border bg-surface p-4 text-left shadow-card" aria-label={`Level ${lv.level}, ${ds.current} day streak. Open progress`}>
        <span className="flex items-center gap-2"><span className="text-accent-ink"><Icon name="flame" /></span><span><b className="text-xl tabular-nums">{ds.current}</b> <span className="text-sm text-muted">day streak</span></span></span>
        <span className="flex items-center gap-2"><span className="text-accent-ink"><Icon name="bolt" /></span><span><span className="text-sm text-muted">Level</span> <b className="text-xl tabular-nums">{lv.level}</b></span></span>
      </button>
      <Card className="mb-4 flex items-end gap-2 overflow-hidden pl-5 pt-5">
        <div className="flex-1 self-center pb-5">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-ink">Coach Aibee</p>
          <p className="mt-2 text-lg font-bold">{isTraining ? "Let's make today count – at your pace." : 'Enjoy the rest day. Recovery is progress.'}</p>
        </div>
        <CoachImage variant="bust" height={132} className="shrink-0 pr-2" />
      </Card>
      <Card className="p-5">
        <div className="flex items-center gap-3"><span className="text-accent-ink"><Icon name="calendar" /></span><p className="flex-1 font-bold">Your week</p><button type="button" onClick={() => nav('/planner')} className="touch-target -mr-2 px-2 text-sm font-semibold text-accent-ink">Edit plan</button></div>
        <div className="mt-4 grid grid-cols-7 gap-2 text-center text-xs font-semibold">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, n) => (
            <div key={n} className="flex flex-col items-center gap-1.5">
              <span className="text-muted">{d}</span>
              <span className={`grid h-9 w-9 place-items-center rounded-full ${(hasPlan ? (plan[n]?.length ?? 0) > 0 : profile.workoutDays.includes(n)) ? 'bg-lime-grad text-on-accent' : 'bg-surface2 text-muted'} ${n === today ? 'ring-2 ring-ink/60 ring-offset-2 ring-offset-surface' : ''}`}>
                {(hasPlan ? (plan[n]?.length ?? 0) > 0 : profile.workoutDays.includes(n)) ? <Icon name="dumbbell" size={16} /> : '·'}
              </span>
            </div>))}
        </div>
      </Card>
    </Screen>
  )
}
