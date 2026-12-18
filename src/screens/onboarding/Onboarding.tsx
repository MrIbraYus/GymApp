import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Button } from '../../components/ui/Button'
import { Switch } from '../../components/ui/Switch'
import { Chip } from '../../components/ui/Chip'
import { Icon, type IconName } from '../../components/ui/Icon'
import { LogoMark, Wordmark } from '../../components/ui/Logo'
import { Segmented } from '../../components/ui/Segmented'
import { CoachImage } from '../../components/ui/CoachImage'
import { useSettings, type Level } from '../../store/settings'

const INTERESTS = ['Strength', 'Mobility', 'Cardio', 'Core', 'Flexibility', 'General fitness']
const ACTIVITIES = ['Bodyweight', 'Dumbbells', 'Gym machines', 'Running', 'Yoga', 'Stretching']
const LEVELS: { id: Level; title: string; desc: string }[] = [
  { id: 'beginner', title: 'Beginner', desc: 'New to training or returning after a break' },
  { id: 'intermediate', title: 'Intermediate', desc: 'Training regularly for several months' },
  { id: 'advanced', title: 'Advanced', desc: 'Years of consistent training' },
]
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

interface StepDef { id: string; optional: boolean }
const STEPS: StepDef[] = [
  { id: 'welcome', optional: false }, { id: 'intro', optional: false }, { id: 'trainer', optional: false },
  { id: 'interests', optional: true }, { id: 'level', optional: false }, { id: 'activities', optional: true },
  { id: 'days', optional: false }, { id: 'reminders', optional: true }, { id: 'appearance', optional: true },
  { id: 'profile', optional: true },
]

function toggle(list: string[], v: string) { return list.includes(v) ? list.filter((x) => x !== v) : [...list, v] }

export function Onboarding() {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState(1)
  const { profile, updateProfile, theme, setTheme, completeOnboarding } = useSettings()
  const step = STEPS[i]
  const last = i === STEPS.length - 1
  const go = (d: number) => { setDir(d); setI((n) => Math.max(0, Math.min(STEPS.length - 1, n + d))) }
  const next = () => (last ? completeOnboarding() : go(1))
  const canNext = step.id !== 'days' || profile.workoutDays.length > 0

  const Title = ({ t, s }: { t: string; s?: string }) => (
    <header className="mb-6"><h1 className="text-3xl font-extrabold leading-tight">{t}</h1>{s && <p className="mt-2 text-muted">{s}</p>}</header>
  )

  const body = {
    welcome: (
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <LogoMark size={88} /><Wordmark className="mt-4 text-5xl" />
        <p className="mt-3 max-w-xs text-lg text-muted">Your fitness room, always open. Train smart, rest well, stay consistent.</p>
      </div>),
    intro: (
      <>
        <Title t="Built around healthy habits" s="FitR rewards consistency and recovery – never overtraining." />
        <div className="space-y-3">
          {([['dumbbell', 'Guided workouts', 'Follow along with clear demonstrations and rest timers.'],
             ['flame', 'Streaks that respect rest', 'Planned recovery days never break your streak.'],
             ['chart', 'Progress you can see', 'Simple charts and milestones you confirm yourself.']] as [IconName, string, string][]).map(([ic, t, d]) => (
            <div key={t} className="flex gap-4 rounded-card border bg-surface p-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent/15 text-accent-ink"><Icon name={ic} /></span>
              <div><p className="font-bold">{t}</p><p className="text-sm text-muted">{d}</p></div>
            </div>))}
        </div>
      </>),
    trainer: (
      <div className="flex flex-1 flex-col items-center text-center">
        <Title t="Meet Coach Aibee" s="Your personal trainer. Aibee demonstrates exercises and keeps things positive." />
        <div className="my-1 flex w-full flex-1 items-center justify-center"><CoachImage float height="clamp(230px, 46dvh, 470px)" /></div>
        <p className="rounded-card bg-surface2 px-4 py-3 text-sm">“Hey! Ready when you are. We'll go at your pace.”</p>
      </div>),
    interests: (<><Title t="What are you into?" s="Pick any that interest you." />
      <div className="flex flex-wrap gap-3">{INTERESTS.map((x) => <Chip key={x} selected={profile.interests.includes(x)} onClick={() => updateProfile({ interests: toggle(profile.interests, x) })}>{x}</Chip>)}</div></>),
    level: (<><Title t="Your experience level" s="We'll tailor sample routines to this. You can change it any time." />
      <div className="space-y-3">{LEVELS.map((l) => (
        <button key={l.id} onClick={() => updateProfile({ level: l.id })} aria-pressed={profile.level === l.id}
          className={`w-full rounded-card border p-4 text-left ${profile.level === l.id ? 'border-accent bg-accent/10' : 'bg-surface'}`}>
          <p className="font-bold">{l.title}</p><p className="text-sm text-muted">{l.desc}</p>
        </button>))}</div></>),
    activities: (<><Title t="How do you like to train?" s="Choose your preferred activities." />
      <div className="flex flex-wrap gap-3">{ACTIVITIES.map((x) => <Chip key={x} selected={profile.activities.includes(x)} onClick={() => updateProfile({ activities: toggle(profile.activities, x) })}>{x}</Chip>)}</div></>),
    days: (<><Title t="Which days work for you?" s="Pick the days you'd like to train. Other days are rest days – recovery counts." />
      <div className="grid grid-cols-7 gap-1.5">{DAYS.map((d, n) => {
        const on = profile.workoutDays.includes(n)
        return <button key={d} aria-pressed={on} aria-label={d} onClick={() => updateProfile({ workoutDays: on ? profile.workoutDays.filter((x) => x !== n) : [...profile.workoutDays, n].sort() })}
          style={{ minWidth: 0 }} className={`min-h-[56px] aspect-[3/4] rounded-2xl border text-[13px] font-bold ${on ? 'border-transparent bg-lime-grad text-on-accent' : 'bg-surface text-muted'}`}>{d}</button>
      })}</div>
      <p className="mt-4 text-sm text-muted">{profile.workoutDays.length} training day{profile.workoutDays.length === 1 ? '' : 's'} / week{profile.workoutDays.length > 5 ? ' – consider leaving at least two rest days.' : ''}</p></>),
    reminders: (<><Title t="Gentle reminders" s="Optional. We'll save your preference now; reminders on your training days arrive in an upcoming update." />
      <div className="space-y-4 rounded-card border bg-surface p-5">
        <div className="flex items-center justify-between font-semibold">Workout reminders
          <Switch label="Workout reminders" checked={profile.reminder.enabled} onChange={(v) => updateProfile({ reminder: { ...profile.reminder, enabled: v } })} /></div>
        <label className={`flex items-center justify-between font-semibold ${profile.reminder.enabled ? '' : 'opacity-40'}`}>Time
          <input type="time" disabled={!profile.reminder.enabled} value={profile.reminder.time} className="rounded-xl bg-surface2 px-3 py-2"
            onChange={(e) => updateProfile({ reminder: { ...profile.reminder, time: e.target.value } })} /></label>
      </div>
      <p className="mt-3 text-sm text-muted">Your preference is saved now. Delivery requires installing FitR to your Home Screen and allowing notifications (set up in a later release).</p></>),
    appearance: (<><Title t="Choose your look" s="System follows your iPhone's appearance." />
      <Segmented label="Appearance" value={theme} onChange={setTheme} options={[{ id: 'dark', label: 'Dark' }, { id: 'light', label: 'Light' }, { id: 'system', label: 'System' }]} />
      <div className="mt-6 rounded-card border bg-surface p-5"><p className="font-bold">Preview</p><p className="text-sm text-muted">This card updates instantly.</p>
        <div className="mt-3 h-2 overflow-hidden rounded-pill bg-surface2"><div className="h-full w-2/3 bg-lime-grad" /></div></div></>),
    profile: (<><Title t="Create your profile" s="Just a first name. Nothing else is required." />
      <input aria-label="First name" autoComplete="given-name" maxLength={30} placeholder="First name" value={profile.name}
        onChange={(e) => updateProfile({ name: e.target.value })}
        className="w-full rounded-card border bg-surface px-5 py-4 text-lg font-semibold outline-none focus:border-accent" /></>),
  }[step.id]

  return (
    <div className="fixed inset-0 flex flex-col bg-bg bg-hero px-6 pt-safe pb-safe">
      <div className="flex h-10 items-center justify-between">
        {i > 0 ? <button aria-label="Back" onClick={() => go(-1)} className="touch-target -ml-2 grid place-items-center text-muted"><Icon name="back" /></button> : <span />}
        <div className="flex gap-1.5" aria-label={`Step ${i + 1} of ${STEPS.length}`}>
          {STEPS.map((_, n) => <span key={n} className={`h-1.5 rounded-pill transition-all ${n === i ? 'w-6 bg-accent' : n < i ? 'w-1.5 bg-accent/60' : 'w-1.5 bg-surface2'}`} />)}
        </div>
        {step.optional ? <button onClick={next} className="touch-target text-sm font-semibold text-muted">Skip</button> : <span className="w-11" />}
      </div>
      <div className="relative mt-4 flex-1 overflow-y-auto no-scrollbar">
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={step.id} custom={dir} className="flex min-h-full flex-col"
            initial={{ opacity: 0, x: 40 * dir }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -40 * dir }} transition={{ duration: 0.22 }}>
            {body}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="pt-4"><Button className="w-full" disabled={!canNext} onClick={next}>{last ? 'Start training' : step.id === 'welcome' ? 'Get started' : 'Continue'}</Button></div>
    </div>
  )
}
