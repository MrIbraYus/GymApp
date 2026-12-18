import { useCallback, useEffect, useRef, useState } from 'react'
import { videoAspect, videoSources, type Exercise } from '../lib/exercises'
import { CoachImage } from './ui/CoachImage'
import { Icon, type IconName } from './ui/Icon'

export const CATEGORY_ICON: Record<string, IconName> = {
  Legs: 'run', Chest: 'dumbbell', Back: 'dumbbell', Shoulders: 'dumbbell', Arms: 'dumbbell', Core: 'target',
  Cardio: 'bolt', Mobility: 'yoga', Stretching: 'yoga',
}

/** Static fallback shown when no video exists / it fails to load. Honest about it and still useful (written positions). */
export function ExerciseFallback({ exercise, compact = false }: { exercise: Exercise; compact?: boolean }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-forest/70 p-4 text-center" role="img" aria-label={`${exercise.name}: demonstration video not available`}>
      {compact ? <span className="grid h-14 w-14 place-items-center rounded-3xl bg-accent/15 text-accent-ink"><Icon name={CATEGORY_ICON[exercise.category] ?? 'dumbbell'} size={30} /></span>
        : <CoachImage variant="bust" height={150} />}
      <p className={`font-bold ${compact ? "text-sm leading-tight" : ""}`}>{exercise.name}</p>
      <p className="rounded-pill bg-surface2 px-3 py-1 text-xs font-semibold text-muted">{compact ? "Video coming soon" : "Coach Aibee demo video coming soon"}</p>
      {!compact && (
        <div className="mt-1 grid max-w-xs grid-cols-2 gap-2 text-left text-xs text-muted">
          <p><b className="text-ink">Start:</b> {exercise.startPosition}</p>
          <p><b className="text-ink">Finish:</b> {exercise.finishPosition}</p>
        </div>)}
    </div>
  )
}

/** Poster-only thumbnail for list cards (never loads the video file). */
export function ExerciseThumb({ exercise }: { exercise: Exercise }) {
  const poster = videoSources(exercise).poster
  const [bad, setBad] = useState(!poster)
  return bad || !poster
    ? <div className="relative grid h-full w-full place-items-center overflow-hidden bg-gradient-to-br from-forest to-surface2 text-accent-ink">
        <span className="absolute -bottom-4 -right-3 opacity-[0.12]"><Icon name={CATEGORY_ICON[exercise.category] ?? 'dumbbell'} size={96} strokeWidth={1.4} /></span>
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-accent/15 ring-1 ring-accent/30"><Icon name={CATEGORY_ICON[exercise.category] ?? 'dumbbell'} size={26} /></span></div>
    : <img src={poster} alt="" loading="lazy" onError={() => setBad(true)} className="h-full w-full object-cover" />
}

/**
 * Reusable demonstration player. Muted + looping + inline (iOS-safe), poster while loading, lazy play when visible,
 * paused when off-screen / tab hidden / reduced-motion, static fallback on error. No autoplay with sound.
 */
export function ExerciseVideo({ exercise, className = '', autoPlay = true, compact = false }: { exercise: Exercise; className?: string; autoPlay?: boolean; compact?: boolean }) {
  const { sources, poster } = videoSources(exercise)
  const ref = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'error'>(sources.length ? 'loading' : 'error')
  const [playing, setPlaying] = useState(false)
  const failed = useRef(0)
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => { failed.current = 0; setState(sources.length ? 'loading' : 'error') }, [exercise.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const play = useCallback(() => { ref.current?.play().then(() => setPlaying(true)).catch(() => setPlaying(false)) }, [])
  const pause = useCallback(() => { ref.current?.pause(); setPlaying(false) }, [])

  // play only while visible (battery/data friendly)
  useEffect(() => {
    const el = ref.current; if (!el || state === 'error') return
    const io = new IntersectionObserver(([e]) => { if (!autoPlay || reduce) return; e.isIntersecting && !document.hidden ? play() : pause() }, { threshold: 0.5 })
    io.observe(el)
    const vis = () => { if (document.hidden) pause() }
    document.addEventListener('visibilitychange', vis)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', vis) }
  }, [state, autoPlay, reduce, play, pause])

  if (state === 'error') return <div className={`overflow-hidden ${className}`} style={{ aspectRatio: 0.8 }}><ExerciseFallback exercise={exercise} compact={compact} /></div>
  return (
    <div className={`relative overflow-hidden bg-forest/60 ${className}`} style={{ aspectRatio: videoAspect(exercise) }}>
      {state === 'loading' && <div className="absolute inset-0 animate-pulse bg-surface2/60" aria-hidden />}
      <video ref={ref} key={exercise.id} muted loop playsInline preload="metadata" poster={poster} disablePictureInPicture
        aria-label={`${exercise.name} demonstration`} className="h-full w-full object-cover"
        onLoadedData={() => setState('ready')} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => { if (++failed.current >= sources.length) setState('error') }}>
        {sources.map((s) => <source key={s.src} src={s.src} type={s.type} onError={() => { if (++failed.current >= sources.length) setState('error') }} />)}
      </video>
      {state === 'ready' && (
        <button onClick={() => (playing ? pause() : play())} aria-label={playing ? 'Pause demonstration' : 'Play demonstration'}
          className="touch-target absolute bottom-3 right-3 grid h-11 w-11 place-items-center rounded-full bg-black/55 text-white backdrop-blur">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">{playing ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" /> : <path d="M8 5v14l11-7z" />}</svg>
        </button>)}
    </div>
  )
}
