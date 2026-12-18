import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Icon } from '../components/ui/Icon'
import { ProgressRing } from '../components/ui/ProgressRing'
import { useCatalogue } from '../lib/exercises'
import { dateForWeekday, WEEK_ORDER, WEEKDAYS, weekStart } from '../lib/planner'
import { achievementStatus, challengeProgress, dayKey, dayStreaks, levelInfo, statsOf, totalXp, weekStreak } from '../lib/progress'
import { useChallenges } from '../store/challenges'
import { useHistory } from '../store/history'
import { useSettings } from '../store/settings'
import { Bar, ChartBar, CountUp, Reveal, stagger } from '../components/motion'
import { Screen } from './Screen'

export function Progress() {
  const nav = useNavigate(); const sessions = useHistory((s) => s.sessions); const profile = useSettings((s) => s.profile)
  const { challenges } = useCatalogue(); const { joined, join, leave } = useChallenges()
  const now = new Date(); const target = Math.max(1, profile.workoutDays.length)
  const m = useMemo(() => {
    const t = new Date(); const ds = dayStreaks(sessions, t); const ws = weekStreak(sessions, t, target); const lv = levelInfo(totalXp(sessions))
    const st = statsOf(sessions, t, target); const start = weekStart(t)
    const week = WEEK_ORDER.map((w) => { const d = dateForWeekday(start, w); const k = dayKey(d)
      const mins = Math.round(sessions.filter((s) => s.sets.length && dayKey(new Date(s.startedAt)) === k).reduce((n, s) => n + s.durationSec, 0) / 60); return { w, mins, today: k === dayKey(t) } })
    return { ds, ws, lv, st, week, ach: achievementStatus(st) }
  }, [sessions, target])
  const maxMin = Math.max(30, ...m.week.map((x) => x.mins))
  const doneCount = m.ach.filter((a) => a.done).length

  return (
    <Screen title="Progress" subtitle="Your consistency, at your own pace">
      {sessions.length === 0 && (
        <Card className="mb-4 p-5 text-center"><p className="font-bold">Your journey starts with one workout</p>
          <p className="mt-1 text-sm text-muted">Finish and save a workout to earn XP, start a streak and unlock achievements.</p>
          <Button className="mt-4" onClick={() => nav('/workouts')}>Choose a workout</Button></Card>)}

      <Reveal><Card className="mb-4 flex items-center gap-5 p-5">
        <ProgressRing size={92} stroke={9} value={m.lv.fraction}><span className="text-xl font-extrabold"><CountUp value={m.lv.level} /></span></ProgressRing>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-accent-ink">Level {m.lv.level}</p>
          <p className="text-2xl font-extrabold"><CountUp value={m.lv.xp} /> XP</p>
          <p className="text-sm text-muted">{m.lv.to - m.lv.xp} XP to level {m.lv.level + 1}</p>
        </div>
      </Card></Reveal>

      <Reveal delay={0.05} className="mb-4 grid grid-cols-2 gap-3">
        <Card className="p-4"><span className="text-accent-ink"><Icon name="flame" /></span><p className="mt-2 text-3xl font-extrabold"><CountUp value={m.ds.current} /></p>
          <p className="text-sm font-semibold">day streak</p><p className="text-xs text-muted">{m.ds.current === 0 ? 'Any workout starts one' : m.ds.todayDone ? 'Done for today' : 'Train today to extend it'} · best {m.ds.best}</p></Card>
        <Card className="p-4"><span className="text-accent-ink"><Icon name="calendar" /></span><p className="mt-2 text-3xl font-extrabold"><CountUp value={m.ws.streak} /></p>
          <p className="text-sm font-semibold">week streak</p><p className="text-xs text-muted">{m.ws.thisWeek}/{m.ws.target} days this week</p></Card>
      </Reveal>
      <p className="-mt-1 mb-4 px-1 text-xs text-muted">Rest days are part of training. The week streak counts weeks where you reach your goal of {target} {target === 1 ? 'day' : 'days'} (set in Profile), and the current week only counts once you get there.</p>

      <Reveal className="mb-4 grid grid-cols-2 gap-3">
        <Button variant="soft" onClick={() => nav('/insights')}>Insights &amp; goals</Button>
        <Button variant="soft" onClick={() => nav('/report')}>Weekly report</Button>
      </Reveal>
      <Reveal><Card className="mb-6 p-5">
        <p className="font-bold">This week</p>
        <div className="mt-4 flex h-28 items-end justify-between gap-2" role="img" aria-label={`Minutes trained each day this week: ${m.week.map((x) => `${WEEKDAYS[x.w]} ${x.mins}`).join(', ')}`}>
          {m.week.map((x) => (
            <div key={x.w} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <ChartBar heightPct={Math.max(6, (x.mins / maxMin) * 100)} active={x.mins > 0} index={x.w} />
              <span className={`text-[11px] font-semibold ${x.today ? 'text-ink' : 'text-muted'}`}>{WEEKDAYS[x.w][0]}</span>
            </div>))}
        </div>
        <p className="mt-3 text-sm text-muted">{m.st.workouts} {m.st.workouts === 1 ? 'workout' : 'workouts'} · {m.st.minutes} min in total</p>
      </Card></Reveal>

      <h2 className="mb-3 text-lg font-bold">Challenges</h2>
      <p className="mb-3 text-sm text-muted">Optional, short goals. Join any time; leaving costs nothing.</p>
      <ul className="mb-6 space-y-3">
        {challenges.map((c) => { const start = joined[c.id]; const p = start ? challengeProgress(c, start, sessions, now) : null
          return (
            <li key={c.id}><Reveal delay={stagger(challenges.indexOf(c), 0.05, 4)}><Card className="p-4">
              <div className="flex items-start justify-between gap-3"><div><p className="font-extrabold">{c.name}</p><p className="mt-0.5 text-sm text-muted">{c.description}</p></div>
                {p?.done && <span className="shrink-0 rounded-pill bg-accent/15 px-3 py-1 text-xs font-bold text-accent-ink"><span className="inline-flex items-center gap-1"><Icon name="check" size={14} strokeWidth={2.6} />Completed</span></span>}</div>
              {p && (<>
                <div className="mt-3"><Bar pct={p.fraction * 100} label={`${c.name} progress`} max={p.target} now={Math.min(p.value, p.target)} /></div>
                <p className="mt-1.5 text-xs text-muted">{Math.min(p.value, p.target)} of {p.target} {c.metric === 'minutes' ? 'minutes' : c.metric === 'activeDays' ? 'active days' : 'workouts'}
                  {p.done ? '' : p.ended ? ' · This one has ended. You can start it again.' : ` · ${p.daysLeft} ${p.daysLeft === 1 ? 'day' : 'days'} left`}</p></>)}
              <div className="mt-3">
                {!start ? <Button variant="soft" className="w-full" onClick={() => join(c.id)}>Join challenge</Button>
                  : <Button variant="soft" className="w-full" onClick={() => { leave(c.id); if (p?.ended) join(c.id) }}>{p?.ended ? 'Start again' : p?.done ? 'Clear' : 'Leave challenge'}</Button>}
              </div></Card></Reveal></li>)})}
      </ul>

      <div className="mb-3 flex items-end justify-between"><h2 className="text-lg font-bold">Achievements</h2><p className="text-sm text-muted">{doneCount} of {m.ach.length}</p></div>
      <ul className="grid grid-cols-2 gap-3">
        {m.ach.map((a, i) => (
          <li key={a.id}><Reveal delay={stagger(i % 2, 0.06)} className="h-full"><Card className={`h-full p-4 ${a.done ? '' : 'opacity-70'}`}>
            <span className={`grid h-10 w-10 place-items-center rounded-2xl ${a.done ? 'bg-lime-grad text-on-accent' : 'bg-surface2 text-muted'}`}><Icon name={a.done ? a.icon : 'lock'} size={20} /></span>
            <p className="mt-2 font-bold leading-tight">{a.name}</p><p className="mt-0.5 text-xs text-muted">{a.description}</p>
            {!a.done && <p className="mt-2 text-xs font-semibold tabular-nums">{Math.min(a.value, a.target)} / {a.target}</p>}
            {a.done && <p className="mt-2 text-xs font-semibold text-accent-ink">Unlocked</p>}</Card></Reveal></li>))}
      </ul>
    </Screen>
  )
}
