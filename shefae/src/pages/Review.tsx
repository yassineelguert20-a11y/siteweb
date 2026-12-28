import { useCallback, useEffect, useState } from 'react'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import { useAuth } from '../services/auth'
import { callStore, errorCode } from '../services/store'
import { QuestionList } from '../components/QuestionList'
import { PageHead } from '../components/PageHead'

interface Item {
  order_id: string; product_name: string; customer_name: string; customer_email: string | null; mode: 'sandbox' | 'live'; automatic: boolean; submitted_at: string
  birth_date: string | null; birth_time: string | null; birth_place: string | null; details: Record<string, unknown> | null; draft: string | null
}

/** On the account page, for the owner only: how many readings wait for approval. */
export function ReviewLink() {
  const all = useT(), t = all.review
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => { callStore<{ reviewer: boolean; count: number }>('store-order', { action: 'review_count' }).then((r) => { if (r.reviewer) setCount(r.count) }, () => {}) }, [])
  if (count === null) return null
  return <section className="band rose review-link"><div className="wrap row"><h2>{t.waiting(count)}</h2><Link className="btn" to="admin">{all.admin.open}</Link></div></section>
}

function Reading({ item, sent, reload }: { item: Item; sent: () => void; reload: () => void }) {
  const t = useT().review, f = useFormat(), id = item.order_id
  const [text, setText] = useState(item.draft ?? '')
  const [touched, setTouched] = useState(false)
  const [sure, setSure] = useState(false)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ text: '', bad: false })
  // A draft that arrives later fills the box, unless something has been typed there.
  useEffect(() => { if (!touched) setText(item.draft ?? '') }, [item.draft])
  const act = async (action: string, done: () => void) => {
    setBusy(true); setNote({ text: '', bad: false })
    try { await callStore('store-order', { action, order_id: id, text }); done() } catch (e) { setSure(false); setNote({ text: t.errors[errorCode(e)] ?? t.errors.server, bad: true }) }
    setBusy(false)
  }
  const facts: [string, string][] = [
    ...(item.customer_email ? [[t.labels.email, item.customer_email] as [string, string]] : []),
    ...(item.birth_date ? [[t.labels.birth, `${item.birth_date}، ${item.birth_time?.slice(0, 5) ?? t.labels.unknownTime}`] as [string, string]] : []),
    ...(item.birth_place ? [[t.labels.place, item.birth_place] as [string, string]] : []),
    ...Object.entries(item.details ?? {}).filter(([k, v]) => t.labels[k] && typeof v === 'string').map(([k, v]) => [t.labels[k], v as string] as [string, string]),
  ]
  const writing = item.automatic && !item.draft
  return (
    <article className="review">
      <header><h2>{item.product_name}: {item.customer_name}</h2><p className="fine">{f.full(new Date(item.submitted_at))}</p>
        <span className="by-human">{writing ? t.writing : item.draft ? t.ready : t.manual}</span>{item.mode === 'sandbox' && <span className="by-human">{t.test}</span>}</header>
      <div className="review-body">
        <div><h3>{t.details}</h3><dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd dir="auto">{v}</dd></div>)}</dl></div>
        <div className="field"><label htmlFor={`r-${id}`}>{t.text}</label>
          <textarea id={`r-${id}`} rows={18} maxLength={40000} value={text} disabled={busy} aria-describedby={`h-${id}`} onChange={(e) => { setText(e.target.value); setTouched(true); setSure(false) }} />
          <span className="fine" id={`h-${id}`}>{t.hint}</span>
          {sure ? <div className="notice"><p>{t.sureText}</p><div className="row gap-s"><button className="btn" disabled={busy} aria-busy={busy} onClick={() => act('review_send', sent)}>{t.sure}</button><button className="btn quiet" disabled={busy} onClick={() => setSure(false)}>{t.back}</button></div></div>
            : <div className="row gap-s"><button className="btn" disabled={busy || text.trim().length < 40} onClick={() => setSure(true)}>{t.send}</button>
              <button className="btn quiet" disabled={busy || !touched || !text.trim()} onClick={() => act('review_save', () => { setTouched(false); setNote({ text: t.saved, bad: false }) })}>{t.save}</button>
              {item.automatic && item.draft && <button className="text-btn" disabled={busy} onClick={() => act('review_rewrite', () => { setTouched(false); setText(''); reload() })}>{t.rewrite}</button>}</div>}
          <p role="status" className={note.bad ? 'error' : ''}>{note.text}</p>
        </div>
      </div>
    </article>
  )
}

/** The readings waiting for approval. Also shown inside the owner's page. */
export function ReviewList() {
  const all = useT(), t = all.review, { status } = useAuth()
  const [list, setList] = useState<Item[] | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [unsent, setUnsent] = useState('')
  // The reading is already in her account at this point; this sends it to her email too.
  const email = async (id: string) => {
    setUnsent(''); setNote(t.emailing)
    try { const r = await callStore<{ sent: boolean }>('reading-email', { order_id: id }); setNote(r.sent ? t.emailed : t.sent) } catch { setNote(t.emailFailed); setUnsent(id) }
  }
  const load = useCallback(() => callStore<{ list: Item[] }>('store-order', { action: 'review_list' }).then((r) => { setList(r.list); setError('') }, (e) => setError(errorCode(e))), [])
  useEffect(() => { if (status === 'in') load() }, [status, load])
  // While a draft is being written, look for it.
  const writing = !!list?.some((x) => x.automatic && !x.draft)
  useEffect(() => { if (!writing) return; const every = setInterval(() => { if (!document.hidden) load() }, 8000); return () => clearInterval(every) }, [writing, load])

  if (error === 'not_found') return <p>{t.denied}</p>
  return (
    <>
        <p>{t.lead} <button className="text-btn" onClick={load}>{t.refresh}</button></p>
        <p role="status">{note}</p>{unsent && <button className="btn quiet" onClick={() => email(unsent)}>{t.emailAgain}</button>}
        <QuestionList />
        {error ? <p role="alert" className="error">{t.errors[error] ?? t.errors.server}</p> : !list ? <p className="loading">{all.journal.loading}</p> : !list.length && <p className="lead">{t.none}</p>}
        {list?.map((x) => <Reading key={x.order_id} item={x} reload={load} sent={() => { email(x.order_id); setList((l) => l!.filter((y) => y.order_id !== x.order_id)); scrollTo(0, 0) }} />)}
    </>
  )
}

export function Review() {
  const all = useT(), t = all.review, { status } = useAuth()
  if (status === 'loading') return <PageHead tone="lavender" title={t.title}><p role="status" className="loading">{all.journal.loading}</p></PageHead>
  if (status !== 'in') return <PageHead tone="lavender" title={t.title} lead={t.denied}><Link className="btn" to="account">{t.signIn}</Link></PageHead>
  return <><PageHead tone="lavender" title={t.title} /><section className="band"><div className="wrap"><ReviewList /></div></section></>
}
