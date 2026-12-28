import { useT } from '../i18n'
import { isDoor, useProducts } from '../services/store'
import { ArchArt, artFor } from './ArchArt'
import { BuyLink, ProductsState } from './BuyLink'
import { Price } from './Price'

/** The readings prepared by the consultant, each with its picture. Used by the shop. */
export function ProductCards() {
  const s = useT().shop, { products, failed, retry } = useProducts()
  if (!products) return <ProductsState failed={failed} retry={retry} />
  return (
    <ul className="products">{products.filter((x) => !isDoor(x)).map((x) => (
      <li key={x.id} className={`product ${x.id}`}>
        <span className="arch"><ArchArt id={artFor(x.id)} /></span>
        <div className="product-body">
          <h2>{x.name}</h2><p>{x.description}</p><span className="by-human">{x.automatic ? s.auto : s.human}</span>
          <div className="cost"><strong><Price amount={x.price} currency={x.currency} /></strong></div>
          <BuyLink product={x} />
        </div>
      </li>
    ))}</ul>
  )
}
