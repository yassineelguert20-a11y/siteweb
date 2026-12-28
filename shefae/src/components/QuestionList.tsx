import { useCallback, useEffect, useState } from 'react'
import { useFormat, useT } from '../i18n'
import { callStore, errorCode } from '../services/store'
import { TestText } from './TestResult'

interface Item { order_id: string; question: string; asked_at: string; product_name: string; customer_name: string; customer_email: string; mode: 'sandbox' | 'live'; result: string }

interface Done { order_id: string; question: string; answer: string; answered_at: string; product_name: string; customer_email: string }

function Question({ q, sent }: { q: Item; sent: (mailed: boolean) => void }) {
  const all = useT(), t = all.review, a = t.ask, f = useFormat(), id = q.order_id
  const [text, setText] = useState('')
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const act = async () => {
    setBusy(true); setError('')
    try {
      const r = await callStore<{ mailed?: boolean }>('reading-question', { action: 'send', order_id: id, text })
      sent(!!r.mailed)
    } catch (e) { setSure(false); setError(t.errors[errorCode(e)] ?? t.errors.server) }
    setBusy(false)
  }
  return (
    <article className="review">
      <header><h2>{a.title}: {q.customer_name}</h2><p className="fine">{q.product_name}، {f.full(new Date(q.asked_at))}</p>
        <span className="by-human">{a.manual}</span>{q.mode === 'sandbox' && <span className="by-human">{t.test}</span>}</header>
      <div className="review-body">
        <div><h3>{a.question}</h3><p className="ask-q" dir="auto">{q.question}</p><p className="fine"><bdi dir="ltr">{q.customer_email}</bdi></p>
          <details><summary>{a.result}</summary><TestText text={q.result} /></details></div>
        <div className="field"><label htmlFor={`q-${id}`}>{a.answer}</label>
          <textarea id={`q-${id}`} rows={12} maxLength={10000} value={text} disabled={busy} onChange={(e) => { setText(e.target.value); setSure(false) }} />
          {sure ? <div className="notice"><p>{a.sure}</p><div className="row gap-s"><button className="btn" disabled={busy} onClick={act}>{t.sure}</button><button className="btn quiet" disabled={busy} onClick={() => setSure(false)}>{t.back}</button></div></div>
            : <div className="row gap-s"><button className="btn" disabled={busy || text.trim().length < 20} onClick={() => setSure(true)}>{t.send}</button></div>}
          <p role="status" className="error">{error}</p>
        </div>
      </div>
    </article>
  )
}

/** For the owner: questions the site could not answer by itself, and the latest automatic answers to read. */
export function QuestionList() {
  const a = useT().review.ask, f = useFormat()
  const [list, setList] = useState<Item[]>([])
  const [done, setDone] = useState<Done[]>([])
  const [note, setNote] = useState('')
  const load = useCallback(() => callStore<{ list: Item[]; done: Done[] }>('reading-question', { action: 'list' }).then((r) => { setList(r.list); setDone(r.done) }, (e) => { if (errorCode(e) !== 'not_found') setNote(a.failed) }), [])
  useEffect(() => { load() }, [load])
  return <><p role="status">{note}</p>{list.map((q) => <Question key={q.order_id} q={q} sent={(mailed) => { setNote(mailed ? a.mailed : a.sent); setList((l) => l.filter((x) => x.order_id !== q.order_id)) }} />)}
    {done.length > 0 && <details className="ask-done"><summary>{a.done(done.length)}</summary>{done.map((q) => <div key={q.order_id}><p className="fine">{q.product_name}، {f.full(new Date(q.answered_at))}، <bdi dir="ltr">{q.customer_email}</bdi></p><p className="ask-q" dir="auto">{q.question}</p><p className="adm-text" dir="auto">{q.answer}</p></div>)}</details>}</>
}
