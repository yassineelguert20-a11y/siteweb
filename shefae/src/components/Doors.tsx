import { useT } from '../i18n'
import { Link } from '../router'
import { useProducts } from '../services/store'
import { ArchArt, type ArtId } from './ArchArt'
import { Price } from './Price'

/** The "Discover yourself" options. Each one is a product; its price comes from Supabase. */
export function Doors() {
  const t = useT(), { products } = useProducts()
  return (
    <ul className="doors">
      {t.home.discover.items.map((d) => {
        const product = products?.find((p) => p.id === d.product)
        return (
          <li key={d.art} className={`door ${d.art}`}><Link to={product ? `test-${product.id}` : d.to}>
            <span className="arch"><ArchArt id={d.art as ArtId} /></span><strong>{d.title}</strong><span className="door-text">{d.text}</span>
            {product && <span className="door-buy"><b>{t.tests.resultPrice}: <Price amount={product.price} currency={product.currency} /></b><span className="btn quiet">{t.tests.start}</span></span>}
          </Link></li>
        )
      })}
    </ul>
  )
}
