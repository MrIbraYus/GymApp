import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { usePwa } from '../lib/pwa'
import { Icon } from './ui/Icon'

/** Floating status: offline notice, "update ready" and "ready for offline" confirmations. */
export function AppStatus() {
  const { online, needRefresh, offlineReady, update, dismissOfflineReady } = usePwa()
  useEffect(() => { if (!offlineReady) return; const t = setTimeout(dismissOfflineReady, 4000); return () => clearTimeout(t) }, [offlineReady, dismissOfflineReady])
  const msg = needRefresh
    ? { key: 'update', text: 'A new version of FitR is ready.', action: 'Reload', run: update }
    : !online
      ? { key: 'offline', text: 'You are offline. Everything is saved on this device.' }
      : offlineReady
        ? { key: 'ready', text: 'FitR is ready to use offline.', action: 'Got it', run: dismissOfflineReady }
        : null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center px-4 pt-safe">
      <AnimatePresence mode="wait">
        {msg && (
          <motion.div key={msg.key} role="status" initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            className="pointer-events-auto mt-2 flex max-w-md items-center gap-3 rounded-pill border bg-surface/95 py-2 pl-4 pr-2 text-sm font-semibold shadow-lg backdrop-blur-xl">
            <Icon name={msg.key === 'offline' ? 'bolt' : 'check'} size={18} className="shrink-0 text-accent-ink" />
            <span>{msg.text}</span>
            {msg.action && <button type="button" onClick={msg.run} className="touch-target rounded-pill bg-lime-grad px-4 py-2 font-bold text-on-accent">{msg.action}</button>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
