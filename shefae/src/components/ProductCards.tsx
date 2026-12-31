import { useT } from '../i18n'
import { readingsOf, useProducts } from '../services/store'
import { ArchArt, artFor } from './ArchArt'
import { BuyLink, ProductsState } from './BuyLink'
import { Price } from './Price'
import { Sample } from './Services'
import type { MoodId } from '../i18n/ar/moods'

/** The readings prepared by the consultant, each with its picture. Used by the shop. */
export function ProductCards() {
  const t = useT(), s = t.shop, { products, failed, retry } = useProducts()
  if (!products) return <ProductsState failed={failed} retry={retry} />
  return (
    <ul className="products">{readingsOf(products).map((x) => (
      <li key={x.id} className={`product ${x.id}`}>
        <span className="arch"><ArchArt id={artFor(x.id)} /></span>
        <div className="product-body">
          <h2>{x.name}</h2><p>{x.description}</p><span className="by-human">{x.automatic ? s.auto : s.human}</span>
          <div className="cost"><strong><Price amount={x.price} currency={x.currency} /></strong></div>
          <BuyLink product={x} />
          {x.id in t.moods.items && <details className="sample-more"><summary>{t.moods.readSample}<span className="sr">: {x.name}</span></summary><Sample id={x.id as MoodId} /></details>}
        </div>
      </li>
    ))}</ul>
  )
}
