import { useState } from 'react'
import { useT } from '../i18n'
import { planetIds } from '../services/astrology'
import { Glyph } from './Glyph'

const tabs = ['signs', 'planets', 'houses'] as const

/** Free glossary: signs, planets, houses. */
export function Basics() {
  const t = useT(), b = t.chart.basics, a = t.astrology
  const [tab, setTab] = useState<(typeof tabs)[number]>('signs')
  const move = (d: number) => { const n = tabs[(tabs.indexOf(tab) + d + 3) % 3]; setTab(n); document.getElementById(`tab-${n}`)?.focus() }
  return (
    <section className="band rose" id="chart-basics"><div className="wrap">
      <div className="sec-head"><h2>{b.title}</h2><p>{b.lead}</p></div>
      <div role="tablist" className="tabs" aria-label={b.title} onKeyDown={(e) => { if (e.key === 'ArrowLeft') move(1); if (e.key === 'ArrowRight') move(-1) }}>
        {tabs.map((k) => <button key={k} id={`tab-${k}`} role="tab" aria-selected={tab === k} aria-controls="basics-panel" tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)}>{b.tabs[k]}</button>)}
      </div>
      <dl id="basics-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="glossary" key={tab}>
        {tab === 'signs' && a.signs.map((s, i) => <div key={s.name}><dt>{s.name}<span>{a.elements[i % 4]}، {s.word}</span></dt><dd>{s.text}</dd></div>)}
        {tab === 'planets' && planetIds.map((p) => <div key={p}><dt><Glyph id={p} />{a.planets[p].name}<span>{a.planets[p].word}</span></dt><dd>{a.planets[p].text}</dd></div>)}
        {tab === 'houses' && a.houses.map((h) => <div key={h.ordinal}><dt>{h.ordinal}<span>{h.word}</span></dt><dd>{h.area}</dd></div>)}
      </dl>
    </div></section>
  )
}
