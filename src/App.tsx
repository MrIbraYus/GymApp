import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence, MotionConfig, motion } from 'framer-motion'
import { ScrollCtx } from './components/ScrollContext'
import { BottomNav } from './components/BottomNav'
import { Splash } from './screens/Splash'
import { Onboarding } from './screens/onboarding/Onboarding'
import { Home } from './screens/Home'
import { Progress } from './screens/Progress'
import { Workouts } from './screens/Workouts'
import { Library } from './screens/Library'
import { ExerciseDetail } from './screens/ExerciseDetail'
import { Player } from './screens/Player'
import { Profile } from './screens/Profile'
import { useSettings } from './store/settings'
import { useTheme } from './theme/useTheme'
import { useCloudSync } from './lib/useCloudSync'
import { AppStatus } from './components/AppStatus'
import { usePushSync } from './lib/usePushSync'

// secondary screens load on demand to keep the first load fast
const Planner = lazy(() => import('./screens/Planner').then((m) => ({ default: m.Planner })))
const RoutineBuilder = lazy(() => import('./screens/RoutineBuilder').then((m) => ({ default: m.RoutineBuilder })))
const Insights = lazy(() => import('./screens/Insights').then((m) => ({ default: m.Insights })))
const Report = lazy(() => import('./screens/Report').then((m) => ({ default: m.Report })))
const Learn = lazy(() => import('./screens/Learn').then((m) => ({ default: m.Learn })))

export default function App() {
  useTheme()
  useCloudSync()
  usePushSync()
  const onboarded = useSettings((s) => s.onboarded)
  const [splash, setSplash] = useState(true)
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1500); return () => clearTimeout(t) }, [])
  return (
    <MotionConfig reducedMotion="user">
      <AppStatus />
      <AnimatePresence>{splash && <Splash key="splash" />}</AnimatePresence>
      {!splash && !onboarded && <Onboarding />}
      {onboarded && (
        <HashRouter>
          <Shell />
        </HashRouter>
      )}
    </MotionConfig>
  )
}

function Shell() {
  const location = useLocation(); const { pathname } = location; const scroller = useRef<HTMLDivElement>(null)
  const immersive = ['/play', '/exercise', '/builder', '/insights', '/report', '/learn'].some((p) => pathname.startsWith(p))
  return (
    <>
      <div ref={scroller} className="h-full overflow-y-auto">
        <ScrollCtx.Provider value={scroller}>
          {/* opacity-only transition: a transform here would break position:fixed children (player, sheets) */}
          <AnimatePresence mode="wait" initial={false} onExitComplete={() => scroller.current?.scrollTo(0, 0)}>
            <motion.div key={pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }}>
              <Suspense fallback={<div className="grid min-h-[60vh] place-items-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-surface2 border-t-accent" /></div>}>
              <Routes location={location}>
                <Route path="/" element={<Home />} />
                <Route path="/workouts" element={<Workouts />} />
                <Route path="/discover" element={<Library />} />
                <Route path="/exercise/:id" element={<ExerciseDetail />} />
                <Route path="/planner" element={<Planner />} />
                <Route path="/builder/:id" element={<RoutineBuilder />} />
                <Route path="/insights" element={<Insights />} />
                <Route path="/report" element={<Report />} />
                <Route path="/learn/:id" element={<Learn />} />
                <Route path="/play/:id" element={<Player />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="*" element={<Home />} />
              </Routes>
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </ScrollCtx.Provider>
      </div>
      {!immersive && <BottomNav />}
    </>
  )
}
