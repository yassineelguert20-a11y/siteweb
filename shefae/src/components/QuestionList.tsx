import { useCallback, useEffect, useState } from 'react'
import { useFormat, useT } from '../i18n'
import { callStore, errorCode } from '../services/store'
import { TestText } from './TestResult'

interface Item { order_id: string; question: string; asked_at: string; draft: string | null; writing: boolean; product_name: string; customer_name: string; customer_email: string; mode: 'sandbox' | 'live'; result: string }

function Question({ q, sent, reload }: { q: Item; sent: (mailed: boolean) => void; reload: () => void }) {
  const all = useT(), t = all.review, a = t.ask, f = useFormat(), id = q.order_id
  const [text, setText] = useState(q.draft ?? '')
  const [touched, setTouched] = useState(false)
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { if (!touched) setText(q.draft ?? '') }, [q.draft])
  const act = async (action: 'send' | 'rewrite') => {
    setBusy(true); setError('')
    try {
      const r = await callStore<{ mailed?: boolean }>('reading-question', { action, order_id: id, text })
      if (action === 'send') sent(!!r.mailed); else { setTouched(false); setText(''); reload() }
    } catch (e) { setSure(false); setError(t.errors[errorCode(e)] ?? t.errors.server) }
    setBusy(false)
  }
  return (
    <article className="review">
      <header><h2>{a.title}: {q.customer_name}</h2><p className="fine">{q.product_name}، {f.full(new Date(q.asked_at))}</p>
        <span className="by-human">{q.draft ? t.ready : q.writing ? t.writing : a.manual}</span>{q.mode === 'sandbox' && <span className="by-human">{t.test}</span>}</header>
      <div className="review-body">
        <div><h3>{a.question}</h3><p className="ask-q" dir="auto">{q.question}</p><p className="fine"><bdi dir="ltr">{q.customer_email}</bdi></p>
          <details><summary>{a.result}</summary><TestText text={q.result} /></details></div>
        <div className="field"><label htmlFor={`q-${id}`}>{a.answer}</label>
          <textarea id={`q-${id}`} rows={12} maxLength={10000} value={text} disabled={busy} onChange={(e) => { setText(e.target.value); setTouched(true); setSure(false) }} />
          {sure ? <div className="notice"><p>{a.sure}</p><div className="row gap-s"><button className="btn" disabled={busy} onClick={() => act('send')}>{t.sure}</button><button className="btn quiet" disabled={busy} onClick={() => setSure(false)}>{t.back}</button></div></div>
            : <div className="row gap-s"><button className="btn" disabled={busy || text.trim().length < 20} onClick={() => setSure(true)}>{t.send}</button>
              {q.draft && <button className="text-btn" disabled={busy} onClick={() => act('rewrite')}>{t.rewrite}</button>}</div>}
          <p role="status" className="error">{error}</p>
        </div>
      </div>
    </article>
  )
}

/** For the owner: the questions asked after a test result, waiting for approval. */
export function QuestionList() {
  const a = useT().review.ask
  const [list, setList] = useState<Item[]>([])
  const [note, setNote] = useState('')
  const load = useCallback(() => callStore<{ list: Item[] }>('reading-question', { action: 'list' }).then((r) => setList(r.list), (e) => { if (errorCode(e) !== 'not_found') setNote(a.failed) }), [])
  useEffect(() => { load() }, [load])
  const writing = list.some((q) => q.writing)
  useEffect(() => { if (!writing) return; const every = setInterval(() => { if (!document.hidden) load() }, 8000); return () => clearInterval(every) }, [writing, load])
  return <><p role="status">{note}</p>{list.map((q) => <Question key={q.order_id} q={q} reload={load} sent={(mailed) => { setNote(mailed ? a.mailed : a.sent); setList((l) => l.filter((x) => x.order_id !== q.order_id)) }} />)}</>
}
