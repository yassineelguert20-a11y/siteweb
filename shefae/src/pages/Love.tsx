import { useState } from 'react'
import { useT } from '../i18n'
import { ArticleList } from '../components/ArticleList'
import { Glyph } from '../components/Glyph'
import { PageHead } from '../components/PageHead'
import { ReadingOffer } from '../components/BuyLink'

export function Love() {
  const t = useT(), l = t.love, c = l.compat, { signs, elements, pairs } = t.astrology
  const [you, setYou] = useState(3)
  const [other, setOther] = useState(1)
  const pair = pairs[[you % 4, other % 4].sort().join('')]
  const pick = (id: string, label: string, value: number, set: (n: number) => void) => (
    <div className="field"><label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => set(+e.target.value)}>{signs.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}</select>
      <span className="fine">{elements[value % 4]}</span></div>
  )
  return (
    <>
      <PageHead tone="rose" title={l.title} lead={l.lead} />
      <section className="band"><div className="wrap">
        <h2>{l.keysTitle}</h2>
        <ul className="keys">{l.keys.map((k) => <li key={k.title}><Glyph id={k.glyph as 'venus'} /><h3>{k.title}</h3><p>{k.text}</p><p className="ask">{k.ask}</p></li>)}</ul>
      </div></section>
      <section className="band lavender" id="love-compatibility"><div className="wrap">
        <div className="sec-head"><h2>{c.title}</h2><p>{c.lead}</p></div>
        <div className="compat">
          <div className="picks">{pick('sign-you', c.you, you, setYou)}{pick('sign-other', c.other, other, setOther)}</div>
          <dl aria-live="polite"><div><dt>{c.gift}</dt><dd>{pair.gift}</dd></div><div><dt>{c.care}</dt><dd>{pair.care}</dd></div><div><dt>{c.talk}</dt><dd>{pair.talk}</dd></div></dl>
        </div>
        <p className="fine">{c.note}</p>
      </div></section>
      <section className="band"><div className="wrap">
        <ReadingOffer title={l.premium.title} productId="chart">{l.premium.text}</ReadingOffer>
        <h2 className="gap">{l.related}</h2><ArticleList ids={['attachment', 'patterns']} />
        <p className="fine">{l.safety}</p>
      </div></section>
    </>
  )
}
