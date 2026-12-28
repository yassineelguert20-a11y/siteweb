import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { callStore, errorCode, orderKeys } from '../services/store'
import { readTest, type TestId } from '../services/test'

interface View { can: boolean; question: string | null; answer: string | null }

/** Under a test result: she may ask one question. The answer is written and shown here within about a minute. */
export function AskOne({ orderId, id }: { orderId: string; id: TestId }) {
  const t = useT().tests.ask
  const [view, setView] = useState<View | null>(null)
  const [text, setText] = useState(() => readTest(id).question ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const look = () => callStore<View>('reading-question', { action: 'view', ...orderKeys(orderId) }).then(setView, () => {})
  useEffect(() => { look() }, [orderId])
  const waiting = !!view?.question && !view.answer
  useEffect(() => {
    if (!waiting) return
    const every = setInterval(() => { if (!document.hidden) look() }, 5000)
    return () => clearInterval(every)
  }, [waiting, orderId])
  const send = async () => {
    if (text.trim().length < 5) return setError(t.errors.incomplete)
    setBusy(true); setError('')
    try { setView(await callStore<View>('reading-question', { action: 'ask', ...orderKeys(orderId), text })) } catch (e) { if (errorCode(e) === 'already_sent') look(); else setError(t.errors.server) }
    setBusy(false)
  }
  if (!view?.can) return null
  if (view.question) return (
    <section className="ask" aria-live="polite"><h3>{t.yours}</h3><p className="ask-q">{view.question}</p>
      {view.answer ? <><h3>{t.answer}</h3>{view.answer.split(/\n+/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}<p className="fine">{t.byAi}</p></> : <p role="status">{t.waiting}</p>}
    </section>
  )
  return (
    <form className="ask" noValidate onSubmit={(e) => { e.preventDefault(); send() }}>
      <h3>{t.title}</h3><p>{t.lead}</p>
      <div className="field"><label htmlFor="ask-one">{t.label}</label>
        <textarea id="ask-one" rows={4} maxLength={600} value={text} disabled={busy} placeholder={t.hints[id]} aria-invalid={!!error} aria-describedby="ask-note" onChange={(e) => { setText(e.target.value); setError('') }} /></div>
      <p role="alert" className="error">{error}</p>
      <div className="row"><button className="btn" disabled={busy}>{busy ? t.sending : t.send}</button></div>
      <p className="fine" id="ask-note">{t.note}</p>
    </form>
  )
}
