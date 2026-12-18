import { useEffect, useState } from 'react'
import { loadJson } from './exercises'

export interface Block { h?: string; p?: string; list?: string[] }
export interface Article { id: string; title: string; tag: string; minutes: number; summary: string; body: Block[] }
export interface DiscoverData { disclaimer: string; articles: Article[] }

/** Editorial content is data-driven (public/data/discover.json; later a Supabase table), cached for offline reading. */
export function useDiscover() {
  const [s, set] = useState<{ status: 'loading' | 'ready' | 'error'; data: DiscoverData }>({ status: 'loading', data: { disclaimer: '', articles: [] } })
  useEffect(() => {
    let live = true
    loadJson<DiscoverData>('discover.json', 'fitr-discover').then((d) => live && set({ status: 'ready', data: d })).catch(() => live && set((x) => ({ ...x, status: 'error' })))
    return () => { live = false }
  }, [])
  return s
}
