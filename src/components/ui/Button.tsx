import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { haptic } from '../../lib/haptics'

type Variant = 'primary' | 'ghost' | 'soft'
interface Props {
  children: ReactNode; onClick?: () => void; variant?: Variant; disabled?: boolean
  className?: string; type?: 'button' | 'submit'; 'aria-label'?: string
}

const styles: Record<Variant, string> = {
  primary: 'bg-lime-grad text-on-accent shadow-glow font-bold',
  soft: 'bg-surface2 text-ink font-semibold',
  ghost: 'bg-transparent text-muted font-semibold',
}

export function Button({ children, onClick, variant = 'primary', disabled, className = '', type = 'button', ...a }: Props) {
  return (
    <motion.button type={type} whileTap={{ scale: 0.97 }} disabled={disabled} aria-label={a['aria-label']}
      onClick={() => { haptic(); onClick?.() }}
      className={`touch-target rounded-pill px-6 py-3.5 text-base transition-opacity disabled:opacity-40 ${styles[variant]} ${className}`}>
      {children}
    </motion.button>
  )
}
