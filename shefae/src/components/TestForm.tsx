import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { useStoredState } from '../services/storage'
import { COUNT, countries, dateOk, emptyTest, infoReady, OTHER, testKey, type TestId, type TestState } from '../services/test'

/** Birth details, then the questions one by one. `done` is what appears after the last answer; `ask` is the box for her one question. */
export function TestForm({ id, done }: { id: TestId; done: (state: TestState, ask: ReactNode, restart: () => void) => ReactNode }) {
  const all = useT(), t = all.tests, c = all.chart, { questions } = t.items[id]
  const [s, setS] = useStoredState<TestState>(testKey(id), emptyTest)
  const [error, setError] = useState('')
  const title = useRef<HTMLHeadingElement>(null), moved = useRef(false)
  const set = (p: Partial<TestState>) => { setS({ ...s, ...p }); setError('') }
  const go = (step: number, p: Partial<TestState> = {}) => { moved.current = true; set({ ...p, step }) }
  const step = infoReady(s, id) ? Math.min(s.step, COUNT + 1) : 0
  useEffect(() => { if (moved.current) title.current?.focus() }, [step])

  if (step === 0) {
    const submit = () => {
      if ((s.date && !dateOk(s.date)) || (id === 'self_marriage' && s.partnerDate && !dateOk(s.partnerDate))) return setError(t.badDate)
      if (!infoReady({ ...s, partnerDate: '2000-01-01' }, id)) return setError(t.incomplete)
      if (!infoReady(s, id)) return setError(t.incompletePartner)
      go(1)
    }
    return (
      <form className="birth" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
        <div><h2 ref={title} tabIndex={-1}>{t.infoTitle}</h2><p className="fine">{t.infoLead}</p></div>
        <div className="field"><label htmlFor="t-name">{c.name}</label><input id="t-name" type="text" autoComplete="given-name" maxLength={60} value={s.name} onChange={(e) => set({ name: e.target.value })} /></div>
        <div className="field date"><label htmlFor="t-date">{c.date}</label><input id="t-date" type="date" min="1900-01-01" value={s.date} onChange={(e) => set({ date: e.target.value })} /></div>
        <div className="field time"><label htmlFor="t-time">{c.time}</label><input id="t-time" type="time" disabled={s.timeUnknown} value={s.timeUnknown ? '' : s.time} onChange={(e) => set({ time: e.target.value })} /></div>
        <div className="check"><input id="t-unknown" type="checkbox" checked={s.timeUnknown} onChange={(e) => set({ timeUnknown: e.target.checked })} /><label htmlFor="t-unknown">{c.unknown}</label>{s.timeUnknown && <p>{t.timeNote}</p>}</div>
        <div className="field date"><label htmlFor="t-zone">{t.country}</label>
          <select id="t-zone" value={s.zone} onChange={(e) => set({ zone: e.target.value })}><option value="" disabled>{t.choose}</option>{countries.map(([n, z]) => <option key={z} value={z}>{n}</option>)}<option value={OTHER}>{t.other}</option></select></div>
        <div className="field time"><label htmlFor="t-city">{t.city}</label><input id="t-city" type="text" autoComplete="off" maxLength={60} placeholder={t.cityHint} value={s.city} onChange={(e) => set({ city: e.target.value })} /></div>
        {id === 'self_marriage' && <div className="field"><label htmlFor="t-partner">{t.partner}</label><input id="t-partner" type="date" min="1900-01-01" value={s.partnerDate} onChange={(e) => set({ partnerDate: e.target.value })} /></div>}
        <p role="alert" className="error">{error}</p>
        <div className="row"><button className="btn">{t.next}</button></div>
        <p className="fine">{t.privacy}</p>
      </form>
    )
  }
  if (step > COUNT) {
    const ask = (
      <div className="ask ask-early"><h3>{t.ask.title}</h3><p id="t-ask-note">{t.ask.early}</p>
        <div className="field"><label htmlFor="t-ask">{t.ask.optional}</label><textarea id="t-ask" rows={3} maxLength={600} placeholder={t.ask.hints[id]} aria-describedby="t-ask-note" value={s.question ?? ''} onChange={(e) => set({ question: e.target.value })} /></div></div>
    )
    return <div className="birth">{done(s, ask, () => go(0, { answers: emptyTest.answers }))}</div>
  }

  const n = step - 1, item = questions[n]
  // The order of the options changes from question to question, so a pattern cannot be guessed.
  const order = item.a.map((_, i) => (i + n) % item.a.length)
  return (
    <div className="birth question" key={step}>
      <div className="test-progress"><span>{t.progress(step, COUNT)}</span><progress max={COUNT} value={step} aria-label={t.progress(step, COUNT)} /></div>
      <h2 ref={title} tabIndex={-1}>{item.q}</h2>
      <p className="fine">{t.pick}</p>
      <div className="options" role="group" aria-label={item.q}>{order.map((i, k) => (
        <button key={i} type="button" className="option" style={{ animationDelay: `${k * 0.06}s` }} aria-pressed={s.answers[n] === i} onClick={() => go(step + 1, { answers: s.answers.map((a, k) => (k === n ? i : a)) })}>{item.a[i]}</button>
      ))}</div>
      <div className="row"><button type="button" className="btn quiet" onClick={() => go(step - 1)}>{step === 1 ? t.editInfo : t.back}</button></div>
    </div>
  )
}
