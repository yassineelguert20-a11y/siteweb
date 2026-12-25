import { useT } from '../i18n'
import { Link } from '../router'
import { ProductCards } from './ProductCards'

export function Services() {
  const s = useT().shop
  return (
    <section className="band sage" id="services"><div className="wrap">
      <div className="sec-head long"><h2>{s.listTitle}</h2><p>{s.listLead}</p></div>
      <ProductCards heading="h3" />
      <Link className="more" to="shop">{s.visit}</Link>
    </div></section>
  )
}
