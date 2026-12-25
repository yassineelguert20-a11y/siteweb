import { useT } from '../i18n'
import { isDoor, useProducts } from '../services/store'
import { ArchArt, artFor } from './ArchArt'
import { BuyLink, ProductsState } from './BuyLink'
import { Price } from './Price'

/** The readings prepared by the consultant, each with its picture. Used by the shop and the home page. */
export function ProductCards({ heading: H }: { heading: 'h2' | 'h3' }) {
  const s = useT().shop, { products, failed, retry } = useProducts()
  if (!products) return <ProductsState failed={failed} retry={retry} />
  return (
    <ul className="products">{products.filter((x) => !isDoor(x)).map((x) => (
      <li key={x.id} className={`product ${x.id}`}>
        <span className="arch"><ArchArt id={artFor(x.id)} /></span>
        <div className="product-body">
          <H>{x.name}</H><p>{x.description}</p><span className="by-human">{s.human}</span>
          <div className="cost"><strong><Price amount={x.price} currency={x.currency} /></strong><span>{s.once}</span></div>
          <BuyLink product={x} />
        </div>
      </li>
    ))}</ul>
  )
}
