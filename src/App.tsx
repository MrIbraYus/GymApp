import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { BottomNav } from './components/BottomNav'
import { Splash } from './screens/Splash'
import { Onboarding } from './screens/onboarding/Onboarding'
import { Home } from './screens/Home'
import { Progress } from './screens/Progress'
import { Workouts } from './screens/Workouts'
import { Library } from './screens/Library'
import { ExerciseDetail } from './screens/ExerciseDetail'
import { Player } from './screens/Player'
import { RoutineBuilder } from './screens/RoutineBuilder'
import { Planner } from './screens/Planner'
import { Insights } from './screens/Insights'
import { Report } from './screens/Report'
import { Learn } from './screens/Learn'
import { Profile } from './screens/Profile'
import { useSettings } from './store/settings'
import { useTheme } from './theme/useTheme'
import { useCloudSync } from './lib/useCloudSync'

export default function App() {
  useTheme()
  useCloudSync()
  const onboarded = useSettings((s) => s.onboarded)
  const [splash, setSplash] = useState(true)
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1500); return () => clearTimeout(t) }, [])
  return (
    <>
      <AnimatePresence>{splash && <Splash key="splash" />}</AnimatePresence>
      {!splash && !onboarded && <Onboarding />}
      {onboarded && (
        <HashRouter>
          <Shell />
        </HashRouter>
      )}
    </>
  )
}

function Shell() {
  const { pathname } = useLocation()
  const immersive = pathname.startsWith('/play') || pathname.startsWith('/exercise') || pathname.startsWith('/builder') || pathname.startsWith('/insights') || pathname.startsWith('/report') || pathname.startsWith('/learn')
  return (
    <>
      <div className="h-full overflow-y-auto">
        <Routes>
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
      </div>
      {!immersive && <BottomNav />}
    </>
  )
}
