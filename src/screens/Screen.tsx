import { motion, useScroll, useTransform } from 'framer-motion'
import { useContext, type ReactNode } from 'react'
import { ScrollCtx } from '../components/ScrollContext'

/** Tab screen shell: large title that eases away on scroll, replaced by a compact blurred bar. */
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const container = useContext(ScrollCtx); const { scrollY } = useScroll({ container: container ?? undefined })
  const bar = useTransform(scrollY, [36, 90], [0, 1]); const big = useTransform(scrollY, [0, 110], [1, 0.0]); const lift = useTransform(scrollY, [0, 140], [0, -14])
  return (
    <main className="mx-auto min-h-full max-w-md bg-hero px-5 pt-safe pb-32">
      <motion.div aria-hidden="true" style={{ opacity: bar }} className="pointer-events-none fixed inset-x-0 top-0 z-20 border-b bg-bg/90 pt-safe backdrop-blur-xl">
        <p className="mx-auto max-w-md truncate px-5 py-3 text-center text-[15px] font-bold">{title}</p>
      </motion.div>
      <motion.header style={{ opacity: big, y: lift }} className="pb-5 pt-3">
        <h1 className="text-3xl font-extrabold">{title}</h1>{subtitle && <p className="text-muted">{subtitle}</p>}
      </motion.header>
      {children}
    </main>
  )
}
