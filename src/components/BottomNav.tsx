import { NavLink } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Icon, type IconName } from './ui/Icon'
import { haptic } from '../lib/haptics'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Home', icon: 'home' },
  { to: '/workouts', label: 'Workouts', icon: 'dumbbell' },
  { to: '/discover', label: 'Discover', icon: 'compass' },
  { to: '/progress', label: 'Progress', icon: 'chart' },
  { to: '/profile', label: 'Profile', icon: 'user' },
]

export function BottomNav() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 px-4 pb-safe">
      <ul className="mx-auto flex max-w-md items-center justify-between rounded-[30px] border bg-surface/90 p-1.5 shadow-card backdrop-blur-xl">
        {TABS.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink to={t.to} end={t.to === '/'} onClick={() => haptic(6)}
              className={({ isActive }) => `relative flex flex-col items-center gap-0.5 rounded-[24px] py-2 text-[11px] font-semibold ${isActive ? 'text-on-accent' : 'text-muted'}`}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-[24px] bg-lime-grad shadow-glow" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <span className="relative"><Icon name={t.icon} size={22} /></span><span className="relative">{t.label}</span>
              </>)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
