import { motion, useReducedMotion } from 'framer-motion'
import { asset } from '../../lib/exercises'

const SRC = { full: { src: 'coach/aibee-full.webp', ratio: 560 / 1520 }, bust: { src: 'coach/aibee-bust.webp', ratio: 560 / 700 } } as const

/** Coach Aibee, FitR's trainer: the official character art (transparent cut-out). `height` is a CSS px number or any CSS length (e.g. a clamp()). */
export function CoachImage({ variant = 'full', height = 320, className = '', float = false }: { variant?: 'full' | 'bust'; height?: number | string; className?: string; float?: boolean }) {
  const reduce = useReducedMotion(); const v = SRC[variant]
  return (
    <motion.img src={asset(v.src)} alt="Coach Aibee, your FitR trainer" {...(typeof height === 'number' ? { width: Math.round(height * v.ratio), height } : {})} draggable={false}
      decoding="async" className={`select-none object-contain ${className}`} style={{ height, width: 'auto', maxWidth: '100%' }}
      initial={reduce ? false : { opacity: 0, y: 12 }} animate={reduce || !float ? { opacity: 1, y: 0 } : { opacity: 1, y: [0, -4, 0] }}
      transition={float && !reduce ? { opacity: { duration: 0.4 }, y: { duration: 4, repeat: Infinity, ease: 'easeInOut' } } : { duration: 0.4 }} />
  )
}
