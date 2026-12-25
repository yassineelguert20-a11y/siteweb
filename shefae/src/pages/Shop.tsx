import { prices, services } from '../config'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import { ArchArt } from '../components/ArchArt'
import { PageHead } from '../components/PageHead'
import { PatreonButton } from '../components/Patreon'

export function Shop() {
  const t = useT(), s = t.services, m = t.membership, f = useFormat()
  return (
    <>
      <PageHead tone="rose" title={t.shop.title} lead={t.shop.lead} />
      <section className="band"><div className="wrap">
        <ul className="products">{services.map((x) => (
          <li key={x.id} id={`shop-${x.id}`} className={`product ${x.id}`}>
            <span className="arch"><ArchArt id={x.id} /></span>
            <div className="product-body">
              <h2>{s.items[x.id].title}</h2><p>{s.items[x.id].text}</p>
              <div className="cost"><strong>{s.dollars(x.price)}</strong><span>{x.inMembership ? s.included : s.separate}</span></div>
              <a className="btn" href={x.url} target="_blank" rel="noopener noreferrer">{s.order}<span className="sr">: {s.items[x.id].title} ({t.common.newTab})</span></a>
            </div>
          </li>
        ))}</ul>
        <p className="fine">{s.priceNote(f.date(prices.asOf))} {t.shop.payment}</p>
      </div></section>
      <section className="band lavender" id="shop-membership"><div className="wrap split">
        <div><h2>{t.shop.membershipTitle}</h2><p className="lead">{m.premium.price(s.dollars(prices.membership))}</p>
          <div className="row gap-s"><PatreonButton kind="subscribe" /><Link className="btn quiet" to="membership">{m.learn}</Link></div></div>
        <div><ul className="ticks">{m.premium.items.map((i) => <li key={i}>{i}</li>)}</ul><p className="fine gap-s">{t.shop.access}</p></div>
      </div></section>
    </>
  )
}
