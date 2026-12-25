import { useT } from '../i18n'
import { Link } from '../router'
import { useProducts, type Product } from '../services/store'
import { Price } from './Price'

export const BuyLink = ({ product, quiet }: { product: Product; quiet?: boolean }) => (
  <Link className={`btn ${quiet ? 'quiet' : ''}`} to={`checkout-${product.id}`}>{useT().shop.buy}<span className="sr">: {product.name}</span></Link>
)

/** Points from a free page to the reading that covers the subject in depth. */
export function ReadingOffer({ title, children, productId }: { title: string; children: string; productId: string }) {
  const product = useProducts().products?.find((p) => p.id === productId)
  return (
    <aside className="gate">
      <div><h3>{title}</h3><p>{children}</p></div>
      {product && <div className="gate-state"><strong><Price amount={product.price} currency={product.currency} /></strong><BuyLink product={product} quiet /></div>}
    </aside>
  )
}
export function ProductsState({ failed, retry }: { failed: boolean; retry: () => void }) {
  const t = useT()
  return failed ? <p role="alert">{t.shop.loadFailed} <button className="text-btn" onClick={retry}>{t.journal.retry}</button></p> : <p role="status" className="loading">{t.journal.loading}</p>
}
