import type { ReactNode } from 'react'
export function Screen({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <main className="mx-auto min-h-full max-w-md bg-hero px-5 pt-safe pb-32">
      <header className="pb-5 pt-3"><h1 className="text-3xl font-extrabold">{title}</h1>{subtitle && <p className="text-muted">{subtitle}</p>}</header>
      {children}
    </main>
  )
}
export function Upcoming({ icon, title, text, milestone }: { icon: ReactNode; title: string; text: string; milestone: number }) {
  return (
    <div className="flex flex-col items-center rounded-card border bg-surface px-6 py-12 text-center shadow-card">
      <span className="grid h-16 w-16 place-items-center rounded-3xl bg-accent/15 text-accent-ink">{icon}</span>
      <h2 className="mt-4 text-xl font-bold">{title}</h2>
      <p className="mt-2 max-w-xs text-muted">{text}</p>
      <p className="mt-4 rounded-pill bg-surface2 px-3 py-1 text-xs font-bold text-muted">In development · Milestone {milestone}</p>
    </div>
  )
}
