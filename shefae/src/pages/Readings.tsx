import { useT } from '../i18n'
import { Link } from '../router'
import { PageHead } from '../components/PageHead'
import { Lock } from '../components/Patreon'
import { useMembership } from '../services/membership'

export function Readings() {
  const t = useT(), p = t.readingsPage, member = useMembership() === 'member'
  return (
    <>
      <PageHead tone="sage" title={p.title} lead={p.lead} />
      <section className="band"><div className="wrap">
        <div className="sec-head"><h2>{p.onSite}</h2><p>{p.onSiteLead}</p></div>
        <p className="to-shop"><Link className="btn" to="shop">{t.shop.visit}</Link></p>
        <nav className="jump" aria-label={p.title}>{t.readings.map((r) => <Link key={r.id} to={`readings-${r.id}`}>{r.title}</Link>)}</nav>
        {t.readings.map((r) => (
          <article className="reading-full" id={`readings-${r.id}`} key={r.id}>
            <div><h2>{r.title}</h2><p>{r.summary}</p>
              {member ? <p>{t.membership.memberSoon}</p> : <p className="row"><Lock label={t.membership.required} /><Link className="more" to="membership">{t.membership.learn}</Link></p>}</div>
            <div><h3>{p.includes}</h3><ul className="ticks">{r.includes.map((x) => <li key={x}>{x}</li>)}</ul><h3>{p.needs}</h3><p>{r.needs}</p></div>
            <blockquote><h3>{p.excerpt}</h3><p>{r.excerpt}</p></blockquote>
          </article>
        ))}
      </div></section>
    </>
  )
}
