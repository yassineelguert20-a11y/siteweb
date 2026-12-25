import { prices, services } from '../config'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'

/** One-time services, each linked to its own Patreon post. */
export function Services() {
  const t = useT(), s = t.services, f = useFormat()
  return (
    <section className="band sage" id="services"><div className="wrap">
      <div className="sec-head"><h2>{s.title}</h2><p>{s.lead}</p></div>
      <ul className="services">{services.map((x) => (
        <li key={x.id}>
          <div><h3>{s.items[x.id].title}</h3><p>{s.items[x.id].text}</p></div>
          <div className="cost"><strong>{s.dollars(x.price)}</strong><span>{x.inMembership ? s.included : s.separate}</span></div>
          <a className="btn quiet" href={x.url} target="_blank" rel="noopener noreferrer">{s.order}<span className="sr">: {s.items[x.id].title} ({t.common.newTab})</span></a>
        </li>
      ))}</ul>
      <Link className="more" to="shop">{t.shop.visit}</Link>
      <p className="fine">{s.priceNote(f.date(prices.asOf))}</p>
    </div></section>
  )
}
