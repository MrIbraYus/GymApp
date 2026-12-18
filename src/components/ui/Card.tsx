import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { ease } from '../motion'

/** Surface container. With `reveal` it fades up the first time it scrolls into view. */
export function Card({ children, className = '', reveal = false }: { children: ReactNode; className?: string; reveal?: boolean }) {
  const cls = `rounded-card border bg-surface shadow-card ${className}`
  if (!reveal) return <div className={cls}>{children}</div>
  return (
    <motion.div className={cls} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 0.5, ease }}>
      {children}
    </motion.div>)
}
