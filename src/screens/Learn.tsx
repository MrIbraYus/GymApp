import { useParams } from 'react-router-dom'
import { BackHeader } from '../components/BackHeader'
import { Card } from '../components/ui/Card'
import { Reveal } from '../components/motion'
import { useDiscover } from '../lib/discover'

export function Learn() {
  const { id } = useParams(); const { status, data } = useDiscover(); const a = data.articles.find((x) => x.id === id)
  return (
    <main className="mx-auto min-h-full max-w-md bg-hero px-5 pt-safe pb-32">
      <BackHeader title={a?.title ?? 'Article'} subtitle={a ? `${a.tag} · ${a.minutes} min read` : undefined} />
      {status === 'loading' && <div className="h-40 animate-pulse rounded-card bg-surface2" />}
      {status !== 'loading' && !a && <Card className="p-6 text-center"><p className="font-bold">Article not found</p></Card>}
      {a && (
        <article className="space-y-4">
          <p className="text-lg text-muted">{a.summary}</p>
          {a.body.map((b, i) => (
            <Reveal key={i} y={14}><section>
              {b.h && <h2 className="mb-1 text-lg font-bold">{b.h}</h2>}
              {b.p && <p className="leading-relaxed">{b.p}</p>}
              {b.list && <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">{b.list.map((x) => <li key={x}>{x}</li>)}</ul>}
            </section></Reveal>))}
          <p className="rounded-2xl bg-surface2 p-4 text-xs text-muted">{data.disclaimer}</p>
        </article>)}
    </main>)
}
