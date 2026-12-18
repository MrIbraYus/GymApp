import { describe, expect, it } from 'vitest'
import { filterExercises, videoSources, type Exercise } from './exercises'

const base = { id: 'a', name: 'Squat', category: 'Legs', muscles: ['Glutes'], equipment: ['None'], difficulty: 'beginner', type: 'reps', defaultSets: 3, restSeconds: 60,
  summary: '', startPosition: '', movement: '', finishPosition: '', instructions: [], safety: [], modifications: [], tags: [] } as Exercise

describe('video gating', () => {
  const v = { mp4: 'videos/exercises/a.mp4', webm: 'videos/exercises/a.webm', poster: 'videos/exercises/posters/a.jpg' }
  it('never exposes unreviewed clips', () => expect(videoSources({ ...base, video: { ...v, reviewed: false } }, false).sources).toHaveLength(0))
  it('exposes mp4 first (iOS) then webm once reviewed', () => {
    const r = videoSources({ ...base, video: { ...v, reviewed: true } }, false)
    expect(r.sources.map((s) => s.type)).toEqual(['video/mp4', 'video/webm']); expect(r.poster).toContain('posters/a.jpg')
  })
  it('QA preview mode shows unreviewed clips', () => expect(videoSources({ ...base, video: v }, true).sources).toHaveLength(2))
  it('handles exercises with no video block', () => expect(videoSources(base, true).sources).toEqual([]))
})
describe('filterExercises', () => {
  const list = [base, { ...base, id: 'b', name: 'Plank', category: 'Core', equipment: ['Mat'], difficulty: 'intermediate' } as Exercise]
  it('filters by text, category, difficulty, equipment and favourites', () => {
    expect(filterExercises(list, { q: 'plank', category: '', difficulty: '', equipment: '' })).toHaveLength(1)
    expect(filterExercises(list, { q: '', category: 'Legs', difficulty: '', equipment: '' })[0].id).toBe('a')
    expect(filterExercises(list, { q: '', category: '', difficulty: 'intermediate', equipment: '' })[0].id).toBe('b')
    expect(filterExercises(list, { q: '', category: '', difficulty: '', equipment: 'None' })[0].id).toBe('a')
    expect(filterExercises(list, { q: '', category: '', difficulty: '', equipment: '' }, ['b'], true)[0].id).toBe('b')
  })
})
