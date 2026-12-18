import { haptic } from '../../lib/haptics'

/** Accessible iOS-style toggle (44px tall hit area). */
export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} onClick={() => { haptic(8); onChange(!checked) }}
      className="touch-target relative inline-flex disabled:opacity-40 h-11 w-[60px] shrink-0 items-center justify-center">
      <span className={`block h-8 w-[52px] rounded-full transition-colors ${checked ? 'bg-lime-grad' : 'bg-surface2 ring-1 ring-inset ring-ink/20'}`} />
      <span className={`absolute left-1.5 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-[22px]' : 'translate-x-1'}`} />
    </button>)
}
