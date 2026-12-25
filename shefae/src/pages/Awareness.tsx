import { useT } from '../i18n'
import { Link } from '../router'
import { ArticleList } from '../components/ArticleList'
import { PageHead } from '../components/PageHead'

export function Awareness() {
  const t = useT(), a = t.awareness
  return (
    <>
      <PageHead tone="rose" title={a.title} lead={a.lead} />
      <section className="band"><div className="wrap"><ArticleList /><p className="fine">{a.care}</p></div></section>
      <section className="band sage"><div className="wrap invite"><h2>{t.journal.title}</h2><div><p className="lead">{t.journal.lead}</p><Link className="btn" to="journal">{t.journal.open}</Link></div></div></section>
    </>
  )
}
