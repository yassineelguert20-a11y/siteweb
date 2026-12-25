import { useT } from '../i18n'
import { Link } from '../router'
import { BuyLink } from '../components/BuyLink'
import { PageHead } from '../components/PageHead'
import { useProducts } from '../services/store'

/** Subjects that an existing product already covers. The others are described but not sold. */
const soldAs: Record<string, string> = { chart: 'chart', love: 'chart', career: 'chart' }

export function Readings() {
  const t = useT(), p = t.readingsPage, { products } = useProducts()
  return (
    <>
      <PageHead tone="sage" title={p.title} lead={p.lead} />
      <section className="band"><div className="wrap">
        <p className="to-shop"><Link className="btn" to="shop">{t.shop.visit}</Link></p>
        <nav className="jump" aria-label={p.title}>{t.readings.map((r) => <Link key={r.id} to={`readings-${r.id}`}>{r.title}</Link>)}</nav>
        {t.readings.map((r) => {
          const product = products?.find((x) => x.id === soldAs[r.id])
          return (
            <article className="reading-full" id={`readings-${r.id}`} key={r.id}>
              <div><h2>{r.title}</h2><p>{r.summary}</p>
                {product ? <><p className="fine">{r.id === 'chart' ? '' : p.partOf(product.name)}</p><p className="row"><BuyLink product={product} quiet /></p></> : !soldAs[r.id] && <p className="fine">{p.notSold}</p>}</div>
              <div><h3>{p.includes}</h3><ul className="ticks">{r.includes.map((x) => <li key={x}>{x}</li>)}</ul><h3>{p.needs}</h3><p>{r.needs}</p></div>
              <blockquote><h3>{p.excerpt}</h3><p>{r.excerpt}</p></blockquote>
            </article>
          )
        })}
      </div></section>
    </>
  )
}
