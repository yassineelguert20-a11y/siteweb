import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import type { MoodId } from '../i18n/ar/moods'
import { Link } from '../router'
import { readingsOf, useProducts } from '../services/store'
import { ArchArt, artFor } from './ArchArt'
import { BuyLink, ProductsState } from './BuyLink'
import { Price } from './Price'
import { Locked } from './Taste'

/** An invented example of a reading, always labelled as one. */
export function Sample({ id }: { id: MoodId }) {
  const m = useT().moods, s = m.items[id].sample
  return <figure className="sample"><figcaption>{m.sample}</figcaption><p className="sample-ask"><span>{m.wrote}:</span> «{s.wrote}»</p><blockquote><span className="sr">{m.reply}: </span>{s.reply}</blockquote><p className="fine">{m.sampleNote}</p></figure>
}

/** The readings on the home page: she picks what is on her mind, answers one question, and gets a hint with the reading that fits. */
export function Services() {
  const t = useT(), m = t.moods, { products, failed, retry } = useProducts()
  const [mood, setMood] = useState<MoodId | null>(null), [answer, setAnswer] = useState<number | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!mood) return
    panel.current?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
    panel.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [mood, answer])
  const list = products && readingsOf(products).filter((p) => p.id in m.items), product = list?.find((p) => p.id === mood), item = mood && m.items[mood]
  return (
    <section className="band sage" id="services"><div className="wrap">
      <div className="sec-head"><h2>{t.shop.listTitle}</h2><p>{m.lead}</p></div>
      {list ? <ul className="moods">{list.map((x) => (
        <li key={x.id} className={x.id}><button type="button" aria-pressed={mood === x.id} onClick={() => { setAnswer(null); setMood(x.id as MoodId) }}>
          <span className="arch"><ArchArt id={artFor(x.id)} /></span><strong>{m.items[x.id as MoodId].mood}</strong>
          <span className="mood-name">{x.name}<br /><Price amount={x.price} currency={x.currency} /></span>
        </button></li>
      ))}</ul> : <ProductsState failed={failed} retry={retry} />}
      {item && product && <div className="mood-panel" ref={panel} key={`${mood}-${answer}`}>
        {answer === null ? <>
          <h3 tabIndex={-1}>{item.ask}</h3>
          <div className="mood-answers">{item.answers.map((a, i) => <button key={a.say} type="button" onClick={() => setAnswer(i)}>{a.say}</button>)}</div>
        </> : <>
          <div className="mood-hint"><span>{m.hint}</span><h3 tabIndex={-1}>{item.answers[answer].hint}</h3></div>
          <div className="mood-more"><Sample id={product.id as MoodId} /><Locked title={m.inside} items={item.inside} /></div>
          <div className="mood-buy"><div><strong>{product.name}</strong><span><Price amount={product.price} currency={product.currency} /></span></div><BuyLink product={product} />
            <button type="button" className="text-btn" onClick={() => setAnswer(null)}>{m.again}</button></div>
          <p className="fine">{product.automatic ? t.shop.auto : t.shop.human} {m.light}</p>
        </>}
      </div>}
      <Link className="more" to="shop">{t.shop.visit}</Link>
    </div></section>
  )
}
