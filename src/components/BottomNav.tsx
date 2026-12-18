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
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 translate-y-[15%] border-t bg-surface/85 backdrop-blur-2xl">
      <ul className="mx-auto flex max-w-md items-stretch px-2 pb-dock">
        {TABS.map((t) => (
          <li key={t.to} className="flex-1">
            <NavLink to={t.to} end={t.to === '/'} onClick={() => haptic(6)}
              className={({ isActive }) => `relative flex flex-col items-center gap-1 pb-1 pt-2.5 text-[10.5px] font-semibold tracking-wide transition-colors ${isActive ? 'text-accent-ink' : 'text-muted'}`}>
              {({ isActive }) => (<>
                {isActive && <motion.span layoutId="nav-indicator" className="absolute inset-x-5 top-0 h-[3px] rounded-b-full bg-lime-grad" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
                <motion.span animate={{ scale: isActive ? 1.12 : 1, y: isActive ? -1 : 0 }} transition={{ type: 'spring', stiffness: 400, damping: 24 }}><Icon name={t.icon} size={24} /></motion.span>
                <span>{t.label}</span>
              </>)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
