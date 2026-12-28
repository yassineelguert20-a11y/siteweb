import { useT } from '../i18n'
import { Link } from '../router'
import { PageHead } from '../components/PageHead'

export function Policies() {
  const t = useT().policies
  return (
    <>
      <PageHead tone="lavender" title={t.title} lead={t.lead}>
        <ul className="policy-nav">{t.sections.map((s) => <li key={s.id}><Link className="more" to={`policies-${s.id}`}>{s.title}</Link></li>)}</ul></PageHead>
      {t.sections.map((s) => (
        <section key={s.id} id={`policies-${s.id}`} className="band policy"><div className="wrap"><h2>{s.title}</h2>{s.intro && <p>{s.intro}</p>}
          {s.parts.map((x) => <div key={x.h}><h3>{x.h}</h3>{x.p.map((p) => <p key={p}>{p}</p>)}{x.list && <ul className="ticks">{x.list.map((l) => <li key={l}>{l}</li>)}</ul>}</div>)}</div></section>
      ))}
      <section className="band policy"><div className="wrap"><Link className="btn quiet" to="contact">{t.contact}</Link><p className="fine">{t.updated}</p></div></section>
    </>
  )
}
