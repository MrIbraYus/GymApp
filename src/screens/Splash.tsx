import { motion } from 'framer-motion'
import { LogoMark, Wordmark } from '../components/ui/Logo'

export function Splash() {
  return (
    <motion.div className="fixed inset-0 z-50 grid place-items-center bg-bg bg-hero" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className="flex flex-col items-center gap-4">
        <motion.div initial={{ scale: 0.6, opacity: 0, rotate: -12 }} animate={{ scale: 1, opacity: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 160, damping: 14 }}><LogoMark size={96} /></motion.div>
        <motion.div initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }} className="text-center">
          <Wordmark className="text-4xl" />
          <p className="mt-1 text-sm font-medium tracking-[0.25em] text-muted">FITNESS ROOM</p>
        </motion.div>
        <div className="mt-6 h-1 w-28 overflow-hidden rounded-pill bg-surface2">
          <motion.div className="h-full bg-lime-grad" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 1.2, ease: 'easeInOut' }} />
        </div>
      </div>
    </motion.div>
  )
}
