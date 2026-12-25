import { useT } from '../i18n'
import { ArchArt, hasArt } from '../components/ArchArt'
import { BuyLink, ProductsState } from '../components/BuyLink'
import { Doors } from '../components/Doors'
import { PageHead } from '../components/PageHead'
import { Price } from '../components/Price'
import { isDoor, useProducts } from '../services/store'

export function Shop() {
  const { shop: s, home: { discover } } = useT(), { products, failed, retry } = useProducts()
  return (
    <>
      <PageHead tone="rose" title={s.title} lead={s.lead} />
      <section className="band"><div className="wrap">
        {products ? <ul className="products">{products.filter((x) => !isDoor(x)).map((x) => (
          <li key={x.id} id={`shop-${x.id}`} className={`product ${x.id}`}>
            <span className="arch"><ArchArt id={hasArt(x.id) ? x.id : 'self'} /></span>
            <div className="product-body">
              <h2>{x.name}</h2><p>{x.description}</p>
              <div className="cost"><strong><Price amount={x.price} currency={x.currency} /></strong><span>{s.once}</span></div>
              <BuyLink product={x} />
            </div>
          </li>
        ))}</ul> : <ProductsState failed={failed} retry={retry} />}
        <p className="fine">{s.payment}</p>
      </div></section>
      {products?.some(isDoor) && <section className="band rose"><div className="wrap">
        <div className="sec-head"><h2>{discover.title}</h2><p>{discover.lead}</p></div><Doors />
      </div></section>}
      <section className="band lavender"><div className="wrap split">
        <h2>{s.stepsTitle}</h2>
        <ol className="steps">{s.steps.map((x) => <li key={x.title}><strong>{x.title}</strong><p>{x.text}</p></li>)}</ol>
      </div></section>
      <section className="band sage"><div className="wrap split"><h2>{s.faqTitle}</h2>
        <div className="interp one">{s.faq.map((q) => <details key={q.q}><summary>{q.q}</summary><p>{q.a}</p></details>)}</div></div></section>
    </>
  )
}
