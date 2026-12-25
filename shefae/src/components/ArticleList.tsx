import { useT } from '../i18n'
import { Link } from '../router'

export function ArticleList({ ids }: { ids?: string[] }) {
  const t = useT()
  const list = ids ? t.articles.filter((a) => ids.includes(a.id)) : t.articles
  return (
    <ul className="articles">
      {list.map((a) => (
        <li key={a.id}><Link to={`article-${a.id}`}>
          <span className="topic">{a.topic}</span><strong>{a.title}</strong><span className="excerpt">{a.lead}</span><span className="mins">{t.common.minutes(a.minutes)}</span>
        </Link></li>
      ))}
    </ul>
  )
}
