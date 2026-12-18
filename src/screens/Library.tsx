import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Reveal, ease } from '../components/motion'
import { ExerciseThumb } from '../components/ExerciseVideo'
import { Chip } from '../components/ui/Chip'
import { Icon } from '../components/ui/Icon'
import { filterExercises, useCatalogue } from '../lib/exercises'
import { useHistory } from '../store/history'
import { useDiscover } from '../lib/discover'
import { Screen } from './Screen'

export function Library() {
  const cat = useCatalogue(); const learn = useDiscover()
  const fav = useHistory((s) => s.favourites)
  const [f, setF] = useState({ q: '', category: '', difficulty: '', equipment: '' })
  const [onlyFav, setOnlyFav] = useState(false)
  const categories = useMemo(() => [...new Set(cat.exercises.map((e) => e.category))], [cat.exercises])
  const equipment = useMemo(() => [...new Set(cat.exercises.flatMap((e) => e.equipment))].sort(), [cat.exercises])
  const list = filterExercises(cat.exercises, f, fav, onlyFav)
  const sel = 'touch-target flex-1 rounded-2xl border bg-surface px-3 py-2.5 text-sm font-semibold'
  return (
    <Screen title="Discover" subtitle="Learn and explore">
      {learn.data.articles.length > 0 && (<>
        <h2 className="mb-3 text-lg font-bold">Learn</h2>
        <div className="no-scrollbar -mx-5 mb-6 flex snap-x gap-3 overflow-x-auto px-5">
          {learn.data.articles.map((a) => (
            <motion.div key={a.id} whileTap={{ scale: 0.97 }} className="w-60 shrink-0 snap-start">
              <Link to={`/learn/${a.id}`} className="block h-full rounded-card border bg-surface p-4 shadow-card">
                <span className="rounded-pill bg-accent/15 px-2.5 py-0.5 text-xs font-bold text-accent-ink">{a.tag}</span>
                <p className="mt-2 font-extrabold leading-tight">{a.title}</p><p className="mt-1 line-clamp-2 text-sm text-muted">{a.summary}</p>
                <p className="mt-2 text-xs font-semibold text-muted">{a.minutes} min read</p></Link>
            </motion.div>))}
        </div></>)}
      <Reveal><h2 className="mb-3 text-lg font-bold">Exercise library</h2></Reveal>
      <div className="relative mb-3">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"><Icon name="search" size={20} /></span>
        <input aria-label="Search exercises" type="search" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Search exercises, muscles…"
          className="w-full rounded-pill border bg-surface py-3.5 pl-11 pr-4 font-medium outline-none focus:border-accent" />
      </div>
      <div className="no-scrollbar -mx-5 mb-3 flex gap-2 overflow-x-auto px-5">
        <Chip selected={!f.category && !onlyFav} onClick={() => { setF({ ...f, category: '' }); setOnlyFav(false) }}>All</Chip>
        <Chip selected={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><Icon name="heart" size={16} />Saved</Chip>
        {categories.map((c) => <Chip key={c} selected={f.category === c} onClick={() => setF({ ...f, category: f.category === c ? '' : c })}>{c}</Chip>)}
      </div>
      <div className="mb-5 flex gap-2">
        <select aria-label="Difficulty" className={sel} value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })}>
          <option value="">Any level</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select>
        <select aria-label="Equipment" className={sel} value={f.equipment} onChange={(e) => setF({ ...f, equipment: e.target.value })}>
          <option value="">Any equipment</option>{equipment.map((q) => <option key={q}>{q}</option>)}</select>
      </div>
      {cat.status === 'loading' && <div className="grid grid-cols-2 gap-3">{[0, 1, 2, 3].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-card bg-surface2" />)}</div>}
      {cat.status === 'error' && <div className="rounded-card border bg-surface p-6 text-center"><p className="font-bold">Couldn't load exercises</p>
        <p className="mt-1 text-sm text-muted">Check your connection and try again.</p><button onClick={cat.retry} className="touch-target mt-3 rounded-pill bg-surface2 px-5 py-2 font-semibold">Retry</button></div>}
      {cat.status === 'ready' && list.length === 0 && <div className="rounded-card border bg-surface p-8 text-center"><p className="font-bold">No exercises match</p><p className="mt-1 text-sm text-muted">Try clearing a filter.</p></div>}
      <ul className="grid grid-cols-2 gap-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((e) => (
            <motion.li key={e.id} layout initial={{ opacity: 0, scale: 0.94, y: 16 }} whileInView={{ opacity: 1, scale: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -4% 0px' }}
              exit={{ opacity: 0, scale: 0.94 }} transition={{ duration: 0.4, ease }}>
              <motion.div whileTap={{ scale: 0.97 }}>
                <Link to={`/exercise/${e.id}`} className="block overflow-hidden rounded-card border bg-surface shadow-card">
                  <div className="aspect-[4/3] bg-forest/60"><ExerciseThumb exercise={e} /></div>
                  <div className="p-3"><p className="font-bold leading-tight">{e.name}</p>
                    <p className="mt-0.5 text-xs capitalize text-muted">{e.category} · {e.difficulty}</p></div>
                </Link>
              </motion.div>
            </motion.li>))}
        </AnimatePresence>
      </ul>
    </Screen>
  )
}
