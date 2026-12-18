import { useEffect, useState } from 'react'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'
export interface ExerciseVideo { mp4?: string; webm?: string; poster?: string; /** human-reviewed for form, safety and Coach Aibee consistency; unreviewed clips are never shown */ reviewed?: boolean
  /** width ÷ height of the clip (default 0.8 = 4:5 portrait); the app shows it uncropped at this shape */ aspect?: number
  /** content hash of the clip files; appended to their URLs so a replaced clip is never served from an old browser or offline cache */ v?: string }
export interface Exercise {
  id: string; name: string; category: string; muscles: string[]; equipment: string[]
  difficulty: Difficulty; type: 'reps' | 'time'
  defaultSets: number; defaultReps?: number; defaultSeconds?: number; restSeconds: number
  summary: string; startPosition: string; movement: string; finishPosition: string
  instructions: string[]; safety: string[]; modifications: string[]
  video?: ExerciseVideo; tags: string[]
}
export interface RoutineItem { exerciseId: string; sets: number; reps?: number; seconds?: number; rest: number }
export interface Routine { id: string; name: string; level: Difficulty; description: string; items: RoutineItem[]; /** ISO time of last edit (custom routines; used by sync) */ updatedAt?: string }

const BASE = import.meta.env.BASE_URL
/** Resolve a catalogue-relative asset path (e.g. "videos/exercises/squats.mp4") against the deploy base. */
export const asset = (p?: string) => (p ? (/^(https?:)?\/\//.test(p) ? p : BASE + p.replace(/^\//, '')) : undefined)

// ---- catalogue loading: JSON served as static data (later: Supabase tables with the same shape).
// Network first so edits show without a rebuild; last good copy is kept in localStorage for offline use.
export async function loadJson<T>(file: string, key: string): Promise<T> {
  try {
    const r = await fetch(`${BASE}data/${file}`, { cache: 'no-cache' })
    if (!r.ok) throw new Error(String(r.status))
    const j = await r.json(); try { localStorage.setItem(key, JSON.stringify(j)) } catch { /* quota */ }
    return j as T
  } catch (e) {
    const c = localStorage.getItem(key); if (c) return JSON.parse(c) as T
    throw e
  }
}
import type { Challenge } from './progress'
let catalogue: Promise<{ exercises: Exercise[]; routines: Routine[]; challenges: Challenge[] }> | null = null
export function loadCatalogue() {
  catalogue ??= Promise.all([
    loadJson<{ exercises: Exercise[] }>('exercises.json', 'fitr-exercises'),
    loadJson<{ routines: Routine[] }>('routines.json', 'fitr-routines'),
    loadJson<{ challenges: Challenge[] }>('challenges.json', 'fitr-challenges').catch(() => ({ challenges: [] as Challenge[] })), // optional file
  ]).then(([a, b, c]) => ({ exercises: a.exercises, routines: b.routines, challenges: c.challenges })).catch((e) => { catalogue = null; throw e })
  return catalogue
}
export function useCatalogue() {
  const [state, set] = useState<{ status: 'loading' | 'ready' | 'error'; exercises: Exercise[]; routines: Routine[]; challenges: Challenge[] }>({ status: 'loading', exercises: [], routines: [], challenges: [] })
  const [n, setN] = useState(0)
  useEffect(() => {
    let live = true
    loadCatalogue().then((c) => live && set({ status: 'ready', ...c })).catch(() => live && set((s) => ({ ...s, status: 'error' })))
    return () => { live = false }
  }, [n])
  return { ...state, retry: () => setN((x) => x + 1) }
}

export interface Filters { q: string; category: string; difficulty: string; equipment: string }
export function filterExercises(list: Exercise[], f: Filters, favourites?: string[], onlyFav = false) {
  const q = f.q.trim().toLowerCase()
  return list.filter((e) =>
    (!q || [e.name, e.category, e.summary, ...e.muscles, ...e.tags].join(' ').toLowerCase().includes(q)) &&
    (!f.category || e.category === f.category) && (!f.difficulty || e.difficulty === f.difficulty) &&
    (!f.equipment || (f.equipment === 'None' ? e.equipment.includes('None') : e.equipment.includes(f.equipment))) &&
    (!onlyFav || favourites?.includes(e.id)))
}
/** Shape (width ÷ height) to show an exercise's clip at. */
export const videoAspect = (e: Exercise) => e.video?.aspect ?? 0.8

/** URL of one of a clip's files, versioned so replaced clips always refetch. */
export const videoUrl = (v: ExerciseVideo, path: string) => asset(path)! + (v.v ? `?v=${v.v}` : '')

/** Usable demo sources for an exercise. Clips are only shown once approved (QA can set localStorage['fitr-preview-videos']='1'). */
export function videoSources(e: Exercise, preview = typeof localStorage !== 'undefined' && localStorage.getItem('fitr-preview-videos') === '1') {
  const v = e.video
  if (!v || !(v.reviewed || preview)) return { sources: [] as { src: string; type: string }[], poster: undefined as string | undefined }
  const sources = [v.mp4 && { src: videoUrl(v, v.mp4), type: 'video/mp4' }, v.webm && { src: videoUrl(v, v.webm), type: 'video/webm' }].filter(Boolean) as { src: string; type: string }[]
  return { sources, poster: v.poster ? videoUrl(v, v.poster) : undefined }
}
export const targetLabel = (i: { reps?: number; seconds?: number; sets: number }) =>
  i.reps ? `${i.sets} × ${i.reps} reps` : `${i.sets} × ${i.seconds}s`
