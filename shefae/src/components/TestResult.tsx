import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { errorCode } from '../services/store'
import { readTest, sendTest, testReady, type TestId, type TestState } from '../services/test'
import { TestForm } from './TestForm'

/** A paid test: sends the saved answers once, or lets the customer finish the test here. */
export function TestSender({ orderId, id, done }: { orderId: string; id: TestId; done: () => void }) {
  const t = useT().tests.order
  const [busy, setBusy] = useState(false), [failed, setFailed] = useState(false), sent = useRef(false)
  const send = async (s: TestState) => {
    setBusy(true); setFailed(false)
    try { await sendTest(orderId, id, s); done() } catch (e) { if (errorCode(e) === 'already_sent') done(); else { setFailed(true); setBusy(false) } }
  }
  useEffect(() => { const s = readTest(id); if (!sent.current && testReady(s, id)) { sent.current = true; send(s) } }, [])
  if (busy) return <p role="status" className="loading">{t.writing}</p>
  return <><p role="alert" className="error order-note">{failed ? t.failed : ''}</p><TestForm id={id} done={(s, ask) => <><h2>{t.result}</h2>{ask}<div className="row"><button className="btn" onClick={() => send(s)}>{t.send}</button></div></>} /></>
}

/** The result arrives as text: "## heading" lines start a section. */
export const TestText = ({ text }: { text: string }) => (
  <div className="result">{text.split(/^## /m).filter((x) => x.trim()).map((part, i) => {
    const [title, ...body] = part.trim().split('\n')
    return <section key={i}>{i ? <h3>{title}</h3> : <h2>{title}</h2>}{body.map((p, k) => <p key={k}>{p}</p>)}</section>
  })}</div>
)
