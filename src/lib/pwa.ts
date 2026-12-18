import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

interface InstallEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

interface PwaState {
  needRefresh: boolean
  offlineReady: boolean
  online: boolean
  /** A native install prompt is available (Chromium browsers) */
  canInstall: boolean
  installed: boolean
  update: () => void
  install: () => Promise<void>
  dismissOfflineReady: () => void
}

let applyUpdate: (() => Promise<void>) | undefined
let deferred: InstallEvent | null = null

export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true
/** iPhone/iPad Safari, where installing is a manual Share → Add to Home Screen step. */
export const isIosBrowser = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

export const usePwa = create<PwaState>((set) => ({
  needRefresh: false, offlineReady: false, online: typeof navigator === 'undefined' ? true : navigator.onLine,
  canInstall: false, installed: typeof window !== 'undefined' && isStandalone(),
  update: () => { void applyUpdate?.() },
  install: async () => {
    if (!deferred) return
    await deferred.prompt(); const { outcome } = await deferred.userChoice
    deferred = null; set({ canInstall: false, installed: outcome === 'accepted' })
  },
  dismissOfflineReady: () => set({ offlineReady: false }),
}))

/** Call once at startup: registers the service worker and wires install/online state. */
export function startPwa() {
  const set = usePwa.setState
  applyUpdate = registerSW({
    onNeedRefresh: () => set({ needRefresh: true }),
    onOfflineReady: () => set({ offlineReady: true }),
  })
  window.addEventListener('online', () => set({ online: true }))
  window.addEventListener('offline', () => set({ online: false }))
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as InstallEvent; set({ canInstall: true }) })
  window.addEventListener('appinstalled', () => { deferred = null; set({ canInstall: false, installed: true }) })
}
