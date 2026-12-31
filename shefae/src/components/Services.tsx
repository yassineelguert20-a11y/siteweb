import { useState, type FormEvent } from 'react'
import { useT } from '../i18n'
import type { MoodId } from '../i18n/ar/moods'
import { Link } from '../router'
import { question } from '../services/question'
import { readingsOf, useProducts } from '../services/store'
import { ArchArt, artFor } from './ArchArt'
import { ProductsState } from './BuyLink'
import { Price } from './Price'

/** The readings on the home page: she writes her question, picks its subject, and pays to get the answer. */
export function Services() {
  const t = useT(), m = t.moods, { products, failed, retry } = useProducts()
  const [text, setText] = useState(() => question.get()?.text ?? ''), [topic, setTopic] = useState<MoodId>(() => (question.get()?.product as MoodId) ?? 'partner'), [error, setError] = useState('')
  const list = products && readingsOf(products).filter((p) => p.id in m.items), product = list?.find((p) => p.id === topic) ?? list?.[0]
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!text.trim()) { setError(m.empty); document.getElementById('ask-text')?.focus(); return }
    question.set(product!.id, text.trim())
    location.hash = `checkout-${product!.id}`
  }
  return (
    <section className="band sage" id="services"><div className="wrap">
      <div className="sec-head"><h2>{t.shop.listTitle}</h2><p>{m.lead}</p></div>
      {list && product ? <form className="ask-box" noValidate onSubmit={submit}>
        <div className="ask-write"><label htmlFor="ask-text">{m.question}</label>
          <textarea id="ask-text" rows={5} maxLength={2000} placeholder={m.items[product.id as MoodId].hint} value={text} aria-invalid={!!error} aria-describedby="ask-error" onChange={(e) => { setText(e.target.value); setError('') }} />
          <p id="ask-error" role="alert" className="error">{error}</p></div>
        <fieldset><legend>{m.about}</legend>{list.map((x) => (
          <label key={x.id} className={x.id}><input type="radio" name="ask-topic" checked={x.id === product.id} onChange={() => setTopic(x.id as MoodId)} />
            <span className="arch"><ArchArt id={artFor(x.id)} /></span><span><strong>{m.items[x.id as MoodId].topic}</strong><small>{x.name}</small></span></label>
        ))}</fieldset>
        <div className="ask-pay"><strong><Price amount={product.price} currency={product.currency} /></strong><button className="btn">{m.pay}</button></div>
        <p className="fine">{product.automatic ? t.shop.auto : t.shop.human}</p>
      </form> : <ProductsState failed={failed} retry={retry} />}
      <Link className="more" to="shop">{t.shop.visit}</Link>
    </div></section>
  )
}
