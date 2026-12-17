import { useEffect, useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { BottomNav } from './components/BottomNav'
import { Splash } from './screens/Splash'
import { Onboarding } from './screens/onboarding/Onboarding'
import { Home } from './screens/Home'
import { Workouts, Discover, Progress } from './screens/Tabs'
import { Profile } from './screens/Profile'
import { useSettings } from './store/settings'
import { useTheme } from './theme/useTheme'

export default function App() {
  useTheme()
  const onboarded = useSettings((s) => s.onboarded)
  const [splash, setSplash] = useState(true)
  useEffect(() => { const t = setTimeout(() => setSplash(false), 1500); return () => clearTimeout(t) }, [])
  return (
    <>
      <AnimatePresence>{splash && <Splash key="splash" />}</AnimatePresence>
      {!splash && !onboarded && <Onboarding />}
      {onboarded && (
        <HashRouter>
          <div className="h-full overflow-y-auto">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/workouts" element={<Workouts />} />
              <Route path="/discover" element={<Discover />} />
              <Route path="/progress" element={<Progress />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="*" element={<Home />} />
            </Routes>
          </div>
          <BottomNav />
        </HashRouter>
      )}
    </>
  )
}
