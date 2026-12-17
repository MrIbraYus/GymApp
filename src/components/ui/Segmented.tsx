import { motion } from 'framer-motion'
export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { id: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="relative flex rounded-pill bg-surface2 p-1">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)}
          className={`touch-target relative flex-1 rounded-pill py-2 text-sm font-bold ${value === o.id ? 'text-on-accent' : 'text-muted'}`}>
          {value === o.id && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-pill bg-lime-grad" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  )
}
