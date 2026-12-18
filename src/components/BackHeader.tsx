import { useNavigate } from 'react-router-dom'
import { Icon } from './ui/Icon'

export function BackHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const nav = useNavigate()
  return (
    <header className="flex items-center gap-3 pb-5 pt-3">
      <button type="button" aria-label="Back" onClick={() => nav(-1)} className="touch-target grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface2"><Icon name="back" /></button>
      <div><h1 className="text-2xl font-extrabold leading-tight">{title}</h1>{subtitle && <p className="text-sm text-muted">{subtitle}</p>}</div>
    </header>)
}
