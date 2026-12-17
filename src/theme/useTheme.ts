import { useEffect } from 'react'
import { useSettings } from '../store/settings'

export function resolveTheme(pref: 'dark' | 'light' | 'system', systemLight: boolean) {
  return pref === 'system' ? (systemLight ? 'light' : 'dark') : pref
}

/** Applies the persisted appearance preference and follows the OS in System mode. */
export function useTheme() {
  const pref = useSettings((s) => s.theme)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)')
    const apply = () => {
      const t = resolveTheme(pref, mq.matches)
      document.documentElement.dataset.theme = t
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#070908' : '#f4f6f3')
    }
    apply()
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [pref])
}
