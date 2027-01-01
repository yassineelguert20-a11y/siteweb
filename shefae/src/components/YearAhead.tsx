import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useFormat, useT } from '../i18n'
import { AuthForms } from '../pages/Account'
import { Link } from '../router'
import { useAuth } from '../services/auth'
import { loadProfile } from '../services/profile'
import { question } from '../services/question'
import { useProducts } from '../services/store'
import { countries, dateOk, OTHER } from '../services/test'
import { hereZone, keepBirth, noBirth, YEAR, yearBirth, yearFor, type Birth } from '../services/year'
import { Price } from './Price'
import { SignGlyph } from './SignGlyph'

/** Free: her birth date and time, an account, then what astrology says of her 2027. Under it, the readings that go further. */
export function YearAhead() {
  const t = useT(), y = t.year, c = t.chart, { status, account } = useAuth()
  const [b, setB] = useState<Birth>(() => yearBirth.get() ?? { ...noBirth, zone: hereZone() })
  const [asked, setAsked] = useState(() => yearBirth.get() !== null)
  const [error, setError] = useState('')
  const box = useRef<HTMLDivElement>(null), move = useRef(false)
  const id = account?.id, set = (p: Partial<Birth>) => { setB({ ...b, ...p }); setError('') }

  useEffect(() => {
    if (!id) return
    if (asked) { keepBirth(id, b).catch(() => {}); return }
    let live = true // signed in already: her saved birth date is filled in for her
    loadProfile(id).then((p) => { if (live && p?.date) setB((now) => (now.date ? now : { ...now, date: p.date, time: p.time, timeUnknown: p.timeUnknown })) }, () => {})
    return () => { live = false }
  }, [id, asked])

  const step = !asked ? 'form' : status === 'loading' ? 'wait' : id ? 'result' : 'gate'
  useEffect(() => {
    if (!move.current) return
    if (step === 'result') move.current = false
    box.current?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [step])

  if (status === 'off' || new Date().getFullYear() > YEAR) return null
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!b.date) return setError(y.needDate)
    if (!dateOk(b.date)) return setError(y.badDate)
    if (!b.time && !b.timeUnknown) return setError(y.needTime)
    move.current = true; yearBirth.set(b); setAsked(true)
    // Google brings her back to this address, so it must name this section.
    if (!id) history.replaceState(null, '', `#home-${YEAR}`)
  }
  const restart = () => { move.current = false; yearBirth.clear(); setAsked(false) }

  return (
    <section className="band lavender slim" id={`home-${YEAR}`}><div className="wrap">
      <div className="sec-head"><h2>{y.title}</h2>{step !== 'result' && <p>{y.lead}</p>}</div>
      <div className="match-step" ref={box}>
        {step === 'form' && <form className="birth year-form" noValidate onSubmit={submit}>
          <div className="field"><label htmlFor="y-date">{c.date}</label><input id="y-date" type="date" min="1900-01-01" value={b.date} onChange={(e) => set({ date: e.target.value })} /></div>
          <div className="field"><label htmlFor="y-time">{c.time}</label><input id="y-time" type="time" disabled={b.timeUnknown} value={b.timeUnknown ? '' : b.time} onChange={(e) => set({ time: e.target.value })} /></div>
          <div className="field"><label htmlFor="y-zone">{y.country}</label><select id="y-zone" value={b.zone} onChange={(e) => set({ zone: e.target.value })}>{countries.map(([n, z]) => <option key={z} value={z}>{n}</option>)}<option value={OTHER}>{t.tests.other}</option></select></div>
          <div className="check"><input id="y-unknown" type="checkbox" checked={b.timeUnknown} onChange={(e) => set({ timeUnknown: e.target.checked })} /><label htmlFor="y-unknown">{c.unknown}</label></div>
          <p role="alert" className="error">{error}</p>
          <div className="row"><button className="btn">{y.submit}</button>{!id && <span className="fine">{y.free}</span>}</div>
          <p className="fine">{y.privacy}</p>
        </form>}
        {step === 'wait' && <p role="status" className="loading">{t.journal.loading}</p>}
        {step === 'gate' && <div className="year-gate match-form"><AuthForms intro={y.gate} /><button type="button" className="text-btn" onClick={restart}>{y.change}</button></div>}
        {step === 'result' && <YearResult b={b} restart={restart} />}
      </div>
    </div></section>
  )
}

function YearResult({ b, restart }: { b: Birth; restart: () => void }) {
  const t = useT(), y = t.year, f = useFormat(), { signs } = t.astrology, { products } = useProducts()
  const r = useMemo(() => yearFor(b), [b]), reading = products?.find((p) => p.id === 'chart'), test = products?.find((p) => p.id === 'self_marriage')
  return (
    <div className="year">
      <header><span className="arch"><SignGlyph sign={r.sign} /></span><div><h3 tabIndex={-1}>{y.titles[r.first]}</h3><p>{y.signs(signs[r.sign].name, r.moon === null ? null : signs[r.moon].name)}</p></div></header>
      <div className="year-halves"><section><h4>{y.first}</h4><p>{y.open[r.first]}</p></section><section><h4>{y.second}</h4><p>{y.open[r.second]}</p></section></div>
      <div className="year-rest">
        <section><h4>{y.patience}</h4><p>{y.slow[r.slow]}</p></section>
        <section><h4>{y.moon}</h4><p>{r.moon === null ? y.moonUnknown : y.calm[r.moon]}</p></section>
        <section><h4>{y.days}</h4><dl><div><dt>{y.easy}</dt><dd>{r.easy.map((d) => y.about(f.dayMonth(d))).join('، ')}</dd></div>{r.hard.length > 0 && <div><dt>{y.hard}</dt><dd>{r.hard.map((d) => y.about(f.dayMonth(d))).join('، ')}</dd></div>}</dl></section>
      </div>
      {reading && <aside className="gate">
        <div><h3>{y.offer.title}</h3><p>{y.offer.text}</p></div>
        <div className="gate-state"><strong><Price amount={reading.price} currency={reading.currency} /></strong>
          <Link className="btn" to="checkout-chart" onClick={() => question.set('chart', y.offer.question)}>{y.offer.cta}</Link>
          {test && <Link className="year-small" to="test-self_marriage">{y.offer.small}، <Price amount={test.price} currency={test.currency} /></Link>}</div>
      </aside>}
      <p className="fine">{y.note}</p>
      <div className="row"><button type="button" className="btn quiet" onClick={restart}>{y.again}</button></div>
    </div>
  )
}
