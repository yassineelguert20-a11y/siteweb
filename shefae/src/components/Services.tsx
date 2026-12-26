import { useT } from '../i18n'
import { Link } from '../router'
import { isDoor, useProducts } from '../services/store'
import { BuyLink, ProductsState } from './BuyLink'
import { Price } from './Price'

/** The products as a plain list on the home page. */
export function Services() {
  const t = useT(), { products, failed, retry } = useProducts()
  return (
    <section className="band sage" id="services"><div className="wrap">
      <div className="sec-head long"><h2>{t.shop.listTitle}</h2><p>{t.shop.listLead}</p></div>
      {products ? <ul className="services">{products.filter((x) => !isDoor(x)).map((x) => (
        <li key={x.id}>
          <div><h3>{x.name}</h3><p>{x.description}</p><span className="by-human">{x.automatic ? t.shop.auto : t.shop.human}</span></div>
          <div className="cost"><strong><Price amount={x.price} currency={x.currency} /></strong><span>{t.shop.once}</span></div>
          <BuyLink product={x} quiet />
        </li>
      ))}</ul> : <ProductsState failed={failed} retry={retry} />}
      <Link className="more" to="shop">{t.shop.visit}</Link>
    </div></section>
  )
}
