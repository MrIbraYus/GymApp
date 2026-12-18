import type { ReactNode } from 'react'
import { haptic } from '../../lib/haptics'

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={selected} onClick={() => { haptic(6); onClick() }}
      className={`touch-target flex shrink-0 items-center gap-2 whitespace-nowrap rounded-pill border px-4 py-2.5 text-[15px] font-semibold transition-colors
      ${selected ? 'border-accent bg-accent/15 text-accent-ink' : 'bg-surface text-ink'}`}>
      {children}
    </button>
  )
}
