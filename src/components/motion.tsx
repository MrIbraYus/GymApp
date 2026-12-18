import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from 'framer-motion'
import { useEffect, useMemo, useRef, type ReactNode } from 'react'

export const ease = [0.22, 1, 0.36, 1] as const
export const stagger = (i: number, step = 0.06, max = 8) => Math.min(i, max) * step

/** Fades and lifts its children into place the first time they scroll into view. */
export function Reveal({ children, delay = 0, y = 20, className = '' }: { children: ReactNode; delay?: number; y?: number; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -6% 0px' }} transition={{ duration: 0.55, ease, delay }}>
      {children}
    </motion.div>)
}

/** Counts up to `value` when first visible (jumps straight there for reduced motion). */
export function CountUp({ value, duration = 0.9, className = '' }: { value: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null); const inView = useInView(ref, { once: true }); const reduce = useReducedMotion()
  const mv = useMotionValue(reduce ? value : 0); const text = useTransform(mv, (v) => Math.round(v).toLocaleString())
  useEffect(() => { if (!inView) return; const c = animate(mv, value, { duration: reduce ? 0 : duration, ease }); return () => c.stop() }, [inView, value, duration, reduce, mv])
  return <motion.span ref={ref} className={`tabular-nums ${className}`}>{text}</motion.span>
}

/** Horizontal progress bar that fills when scrolled into view. `pct` is 0–100. */
export function Bar({ pct, className = 'h-2.5', label, max, now }: { pct: number; className?: string; label?: string; max?: number; now?: number }) {
  return (
    <div className={`overflow-hidden rounded-full bg-surface2 ${className}`} {...(label ? { role: 'progressbar', 'aria-label': label, 'aria-valuemin': 0, 'aria-valuemax': max, 'aria-valuenow': now } : {})}>
      <motion.div className="h-full rounded-full bg-lime-grad" initial={{ width: 0 }} whileInView={{ width: `${Math.max(0, Math.min(100, pct))}%` }}
        viewport={{ once: true }} transition={{ duration: 0.8, ease }} />
    </div>)
}

/** Vertical chart bar that grows from the baseline when scrolled into view. */
export function ChartBar({ heightPct, active, index = 0 }: { heightPct: number; active: boolean; index?: number }) {
  return (
    <motion.div className={`w-full origin-bottom rounded-t-md ${active ? 'bg-lime-grad' : 'bg-surface2'}`} style={{ height: `${heightPct}%` }}
      initial={{ scaleY: 0 }} whileInView={{ scaleY: 1 }} viewport={{ once: true }} transition={{ duration: 0.6, ease, delay: stagger(index, 0.03, 16) }} />)
}

/** A short celebratory burst of brand-coloured sparks. Renders nothing for reduced motion. */
export function Burst({ count = 26 }: { count?: number }) {
  const reduce = useReducedMotion()
  const sparks = useMemo(() => Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2 + (i % 3) * 0.2; const d = 90 + ((i * 37) % 90)
    return { x: Math.cos(a) * d, y: Math.sin(a) * d - 30, r: (i * 53) % 360, s: 5 + (i % 4) * 2, c: ['#b8f500', '#3fcf6b', '#e8ffa3', '#ffffff'][i % 4], delay: (i % 5) * 0.02 }
  }), [count])
  if (reduce) return null
  return (
    <div className="pointer-events-none absolute left-1/2 top-10 z-10 h-0 w-0" aria-hidden="true">
      {sparks.map((p, i) => (
        <motion.span key={i} className="absolute rounded-[2px]" style={{ width: p.s, height: p.s * 1.6, background: p.c }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 0.4 }} animate={{ x: p.x, y: p.y + 80, opacity: 0, rotate: p.r, scale: 1 }}
          transition={{ duration: 1.3, ease: 'easeOut', delay: p.delay }} />))}
    </div>)
}
