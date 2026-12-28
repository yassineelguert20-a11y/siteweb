import { useT } from '../i18n'
import { Link } from '../router'
import type { PageProps } from '../App'
import { ArchArt, artFor } from '../components/ArchArt'
import { ProductsState } from '../components/BuyLink'
import { PageHead } from '../components/PageHead'
import { Taste } from '../components/Taste'
import { TestForm } from '../components/TestForm'
import { useProducts } from '../services/store'
import type { TestId } from '../services/test'

export function TestPage({ param, tone = 'rose' }: PageProps & { tone?: 'rose' | 'lavender' }) {
  const all = useT(), t = all.tests, { products, failed, retry } = useProducts()
  const product = products?.find((p) => p.id === param)
  if (!Object.hasOwn(t.items, param) || (products && !product)) return <PageHead tone={tone} title={all.home.discover.title} lead={all.checkout.unknown}><Link className="btn" to="home">{all.nav.home}</Link></PageHead>
  if (!product) return <PageHead tone={tone} title={all.home.discover.title}><ProductsState failed={failed} retry={retry} /></PageHead>
  const id = param as TestId, price = all.shop.dollars(product.price)
  return (
    <section className={`page-head ${tone}`}><div className="wrap checkout">
      <div className="summary">
        <span className={`arch ${id}`}><ArchArt id={artFor(id)} /></span>
        <div><h1>{product.name}</h1><p className="test-price">{t.priceNote(price)}</p>
          <h2>{t.includes}</h2><ul className="ticks">{t.items[id].includes.map((x) => <li key={x}>{x}</li>)}<li>{t.oneQuestion}</li></ul><p className="fine">{t.auto}</p></div>
      </div>
      <TestForm key={id} id={id} done={(_, ask, restart) => <>
        <h2>{t.doneTitle}</h2><p>{t.doneLead}</p>
        {ask}
        <Taste id={id} />
        <div className="total"><span>{t.resultPrice}</span><strong>{price}</strong><span className="fine">{all.shop.once}</span></div>
        <p className="fine">{t.auto}</p>
        <div className="row"><Link className="btn" to={`checkout-${id}`}>{t.pay}</Link><button type="button" className="btn quiet" onClick={restart}>{t.again}</button></div>
      </>} />
    </div></section>
  )
}
