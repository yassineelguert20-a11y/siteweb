import { useT } from '../i18n'
import { Link } from '../router'
import type { PageProps } from '../App'
import { JournalComposer } from '../components/JournalComposer'
import { Awareness } from './Awareness'

export function ArticlePage({ param }: PageProps) {
  const t = useT(), a = t.awareness
  const i = t.articles.findIndex((x) => x.id === param)
  if (i < 0) return <Awareness />
  const article = t.articles[i], next = t.articles[(i + 1) % t.articles.length]
  return (
    <article>
      <header className={`page-head article-head ${article.tone}`}><div className="reading">
        <Link className="more" to="awareness">{a.back}</Link>
        <h1>{article.title}</h1><p className="lead">{article.lead}</p><p className="fine">{article.topic}، {t.common.minutes(article.minutes)}</p>
      </div></header>
      <div className="band"><div className="reading prose">
        {article.body.map((s) => <section key={s.h}>{s.h && <h2>{s.h}</h2>}{s.p.map((p) => <p key={p}>{p}</p>)}</section>)}
        <p className="fine">{a.care}</p>
      </div></div>
      <section className={`band ${article.tone}`}><div className="reading">
        <p>{a.reflect}</p><h2>{article.question}</h2><JournalComposer key={article.id} prompt={article.question} draftKey={article.id} />
      </div></section>
      <div className="band"><div className="reading next"><span>{a.next}</span><Link to={`article-${next.id}`}>{next.title}</Link></div></div>
    </article>
  )
}
