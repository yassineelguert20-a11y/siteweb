import { useT } from '../i18n'
import { isDoor, useProducts } from '../services/store'
import { ArchArt, artFor } from './ArchArt'
import { BuyLink, ProductsState } from './BuyLink'
import { Price } from './Price'

/** Which parts of the "readings" page show what this service is like. */
const samples: Record<string, string[]> = { chart: ['chart'] }

function Sample({ id }: { id: string }) {
  const t = useT(), found = (samples[id] ?? []).flatMap((x) => t.readings.filter((r) => r.id === x))
  if (!found.length) return null
  return (
    <details className="sample"><summary>{t.shop.sample}</summary>
      {found.map((r) => <blockquote key={r.id}><p>{r.excerpt}</p></blockquote>)}<p className="fine">{t.shop.sampleNote}</p>
    </details>
  )
}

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
          <div className="cost"><strong><Price amount={x.price} currency={x.currency} /></strong><span>{s.once}</span></div>
          <BuyLink product={x} />
          <Sample id={x.id} />
        </div>
      </li>
    ))}</ul>
  )
}
