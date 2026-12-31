import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useT } from '../i18n'
import { AuthForms } from '../pages/Account'
import { useAuth } from '../services/auth'
import { savedSign, saveMatch, waiting } from '../services/marriage'
import { MatchResult } from './MatchResult'
import { SignGlyph } from './SignGlyph'

/** Free: she picks her sign, signs in, and sees the sign that suits her for marriage. The result is kept in her account. */
export function MarriageMatch() {
  const t = useT(), m = t.marriage, { signs } = t.astrology, { status, account } = useAuth()
  const [pick, setPick] = useState(waiting.get)
  const [asked, setAsked] = useState(pick !== null)
  const [saved, setSaved] = useState<'' | 'saving' | 'yes' | 'failed'>('')
  const [error, setError] = useState('')
  const box = useRef<HTMLDivElement>(null)
  /** True once she has done something here, so that an older saved result does not replace her choice. */
  const touched = useRef(pick !== null)
  /** Move her to the next step only when her own action led there. */
  const move = useRef(false)
  const id = account?.id

  const save = async (user: string, sign: number) => {
    setSaved('saving')
    const ok = await saveMatch(user, sign).catch(() => false)
    if (ok) waiting.clear()
    setSaved(ok ? 'yes' : 'failed')
  }
  // Signing in reveals the waiting choice by itself. Without one, her saved result comes back.
  useEffect(() => {
    if (!id) return
    if (asked && pick !== null) { save(id, pick); return }
    let live = true
    savedSign(id).then((s) => { if (live && s !== null && !touched.current) { setPick(s); setAsked(true); setSaved('yes') } }, () => {})
    return () => { live = false }
  }, [id])

  const step = asked && pick !== null ? (status === 'loading' ? 'wait' : id ? 'result' : 'gate') : 'pick'
  useEffect(() => {
    if (!move.current) return
    if (step === 'result') move.current = false
    box.current?.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
    box.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  }, [step])

  if (status === 'off') return null
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (pick === null) return setError(m.needSign)
    touched.current = true; move.current = true
    setAsked(true)
    if (id) { save(id, pick); return }
    waiting.set(pick)
    // Google brings her back to this address, so it must name this section.
    history.replaceState(null, '', '#home-marriage')
  }
  const restart = () => { touched.current = true; move.current = false; waiting.clear(); setAsked(false); setSaved('') }

  return (
    <section className="band rose slim" id="home-marriage"><div className="wrap">
      <div className="sec-head"><h2>{m.title}</h2><p>{m.lead}</p></div>
      <div className="match-step" ref={box}>
        {step === 'pick' && <form noValidate onSubmit={submit}>
          <fieldset className="signs"><legend className="sr">{m.choose}</legend>
            {signs.map((s, i) => (
              <label key={s.name}><input type="radio" name="marriage-sign" value={i} checked={pick === i} onChange={() => { touched.current = true; setPick(i); setError('') }} />
                <span className="chip"><SignGlyph sign={i} /><strong>{s.name}</strong></span><span className="sr">{m.dates[i]}</span></label>
            ))}
          </fieldset>
          <p role="alert" className="error">{error}</p>
          <div className="row"><button className="btn">{m.submit}</button><span className="fine">{pick !== null ? `${signs[pick].name}: ${m.dates[pick]}` : id ? '' : m.free}</span></div>
        </form>}
        {step === 'wait' && <p role="status" className="loading">{t.journal.loading}</p>}
        {step === 'gate' && <div className="match-gate">
          <div className="match-mine"><span className="arch"><SignGlyph sign={pick!} /></span><p>{m.yours}</p><strong>{signs[pick!].name}</strong><button type="button" className="text-btn" onClick={restart}>{m.change}</button></div>
          <div className="match-form"><AuthForms intro={m.gate} /></div>
        </div>}
        {step === 'result' && <MatchResult sign={pick!}>
          <div className="row"><button type="button" className="btn quiet" onClick={restart}>{m.again}</button>
            <span role="status" className="fine">{saved === 'yes' ? m.saved : saved === 'failed' ? <>{m.saveFailed} <button type="button" className="text-btn" onClick={() => save(id!, pick!)}>{m.retry}</button></> : ''}</span></div>
        </MatchResult>}
      </div>
    </div></section>
  )
}
