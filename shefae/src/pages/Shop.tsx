import { useT } from '../i18n'
import { ProductCards } from '../components/ProductCards'
import { PageHead } from '../components/PageHead'
import { useProducts } from '../services/store'

export function Shop() {
  const s = useT().shop, { products } = useProducts(), byHand = !!products && !products.some((p) => p.automatic)
  return (
    <>
      <PageHead tone="rose" title={s.title} lead={byHand ? s.lead : s.leadMixed} />
      <section className="band"><div className="wrap">
        <ProductCards />
        <p className="fine">{s.payment}</p>
      </div></section>
      <section className="band lavender"><div className="wrap split">
        <h2>{s.stepsTitle}</h2>
        <ol className="steps">{s.steps.map((x) => <li key={x.title}><strong>{x.title}</strong><p>{x.text}</p></li>)}</ol>
      </div></section>
      <section className="band sage"><div className="wrap split"><h2>{s.faqTitle}</h2>
        <div className="interp one">{s.faq.map((q) => <details key={q.q}><summary>{q.q}</summary><p>{q.a}</p></details>)}</div></div></section>
    </>
  )
}
