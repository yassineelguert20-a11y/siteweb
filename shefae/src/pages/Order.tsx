import { useCallback, useEffect, useState } from 'react'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import type { PageProps } from '../App'
import { useAuth } from '../services/auth'
import { isDoor, readingAfter, callStore, clearPaying, errorCode, justPaid, orderKeys, orderLink, saveOrder, type OrderView } from '../services/store'
import { PageHead } from '../components/PageHead'
import { Price } from '../components/Price'
import { TestSender, TestText } from '../components/TestResult'
import type { TestId } from '../services/test'
import { AskOne } from '../components/AskOne'
import { ReadingOffer } from '../components/BuyLink'
import { ReadingForm } from '../components/ReadingForm'

const stages = ['awaiting_details', 'pending', 'in_progress', 'completed'] as const

export function OrderPage({ param }: PageProps) {
  const all = useT(), t = all.order, f = useFormat(), { status: auth } = useAuth()
  const [id, secret] = param.split('.')
  const [view, setView] = useState<OrderView | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)

  // Opening the private link keeps its secret in this browser and takes it out of the address bar.
  useEffect(() => { if (secret) { saveOrder(id, secret); location.replace(`#order-${id}`) } }, [id, secret])
  const load = useCallback(async () => {
    setError('')
    try { setView(await callStore<OrderView>('store-order', { action: 'view', ...orderKeys(id) })) } catch (e) { setError(errorCode(e)) }
  }, [id])
  useEffect(() => { if (!secret && auth !== 'loading' && auth !== 'off') load() }, [load, secret, auth])

  // Shopify confirms from its side: while she pays in the other tab, this page looks for the confirmation.
  const waiting = view?.order.provider === 'shopify' && (view.order.status === 'created' || view.order.status === 'pending')
  useEffect(() => {
    if (!waiting) return
    const look = () => { if (!document.hidden) callStore<OrderView>('store-order', { action: 'view', ...orderKeys(id) }).then(setView, () => {}) }
    const every = setInterval(look, 3000), stop = setTimeout(() => clearInterval(every), 30 * 60_000)
    document.addEventListener('visibilitychange', look)
    return () => { clearInterval(every); clearTimeout(stop); document.removeEventListener('visibilitychange', look) }
  }, [waiting, id])

  useEffect(() => { if (view?.order.status === 'paid') clearPaying(id) }, [view, id])

  // A reading is written, then approved by the owner: this page shows it as soon as it has been sent.
  const writing = !!view?.reading?.automatic && (view.reading.status === 'pending' || view.reading.status === 'in_progress')
  useEffect(() => {
    if (!writing) return
    const every = setInterval(() => { if (!document.hidden) callStore<OrderView>('store-order', { action: 'view', ...orderKeys(id) }).then(setView, () => {}) }, 30_000)
    return () => clearInterval(every)
  }, [writing, id])

  const act = async (work: () => Promise<unknown>, after?: () => void) => {
    setBusy(true); setNote('')
    try { await work(); after?.() } catch (e) { setNote((t.errors as Record<string, string>)[errorCode(e)] ?? t.errors.server) }
    setBusy(false)
  }
  const download = (file: string) => act(async () => {
    const { url } = await callStore<{ url: string }>('store-order', { action: 'download', ...orderKeys(id), file })
    location.assign(url)
  })

  if (auth === 'off') return <PageHead tone="sage" title={t.title} lead={all.checkout.off} />
  if (error) return <PageHead tone="sage" title={t.title} lead={error === 'not_found' ? t.notFound : t.errors.server}><div className="row"><button className="btn" onClick={load}>{all.journal.retry}</button><Link className="btn quiet" to={auth === 'in' ? 'account' : 'contact'}>{auth === 'in' ? all.nav.account : all.nav.contact}</Link></div></PageHead>
  if (!view) return <PageHead tone="sage" title={t.title}><p role="status" className="loading">{all.journal.loading}</p></PageHead>

  const { order, reading, files } = view, paid = order.status === 'paid', shopify = order.provider === 'shopify', texts = shopify ? { ...t.text, ...t.shopify } : t.text, link = orderLink(id)
  const door = isDoor({ id: order.product_id })
  const confirming = shopify && order.status === 'created' && justPaid.has(id)
  const stage = reading ? stages.indexOf(reading.status) : -1
  return (
    <>
      <section className={`page-head ${paid ? 'sage' : 'rose'}`}><div className="wrap order-head">
        <div>
          {paid && <svg className="paid-mark" viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><circle cx="24" cy="24" r="22" /><path d="m14.5 25 6.5 6.5L34 18" /></svg>}
          <h1>{confirming ? t.confirming : t.head[order.status]}</h1>
          <p className="lead">{door && paid ? (reading?.status === 'awaiting_details' ? all.tests.order.need : all.tests.order.paidLead) : paid && reading?.status === 'awaiting_details' ? t.nextDetails : confirming ? t.confirmingText : texts[order.status]}</p>
          {order.mode === 'sandbox' && <p className="notice test-mode">{t.sandbox}</p>}
          {!paid && !confirming && order.status !== 'refunded' && <div className="row gap-s">
            {(order.status === 'created' || order.status === 'pending') && <button className="btn" disabled={busy} onClick={() => act(() => (shopify ? load() : callStore('paypal-capture-order', orderKeys(id))), shopify ? undefined : load)}>{t.check}</button>}
            {order.status !== 'pending' && <Link className="btn quiet" to={`checkout-${order.product_id}`}>{t.again}</Link>}</div>}
        </div>
        <dl className="receipt">
          <div><dt>{t.product}</dt><dd>{order.product_name}</dd></div>
          <div><dt>{t.amount}</dt><dd><Price amount={order.amount} currency={order.currency} /></dd></div>
          <div><dt>{t.number}</dt><dd><bdi dir="ltr">{order.id.slice(0, 8).toUpperCase()}</bdi></dd></div>
          <div><dt>{t.date}</dt><dd>{f.full(new Date(order.paid_at ?? order.created_at))}</dd></div>
          {order.email && <div><dt>{t.email}</dt><dd><bdi dir="ltr">{order.email}</bdi></dd></div>}
        </dl>
      </div></section>
      <p role="alert" className="error order-note">{note}</p>

      {paid && reading && door && <section className="band"><div className="wrap narrow">
        {reading.status === 'completed' ? <><TestText text={(reading.reply ?? '').split('\n## كيف كُتبت هذه النتيجة')[0]} /><AskOne orderId={id} /><ReadingOffer title={all.moods.after.title} productId={readingAfter(order.product_id)}>{all.moods.after[readingAfter(order.product_id)]}</ReadingOffer></> : <TestSender orderId={id} id={order.product_id as TestId} done={load} />}
      </div></section>}
      {paid && reading && !door && <section className="band"><div className="wrap split">
        <div><h2>{t.progress}</h2>
          <ol className="stages">{stages.map((s, i) => <li key={s} className={i < stage || reading.status === 'completed' ? 'past' : i === stage ? 'now' : ''} aria-current={i === stage ? 'step' : undefined}><strong>{t.stages[s].title}</strong><p>{t.stages[s].text}</p></li>)}</ol></div>
        <div>
          {reading.status === 'awaiting_details' ? <ReadingForm orderId={id} productId={order.product_id} automatic={reading.automatic} done={load} />
            : reading.status === 'completed' ? <div className="reply"><h2>{t.reply}</h2>{reading.reply && (reading.reply.startsWith('## ') ? <TestText text={reading.reply} /> : <p>{reading.reply}</p>)}{reading.has_file && <button className="btn" disabled={busy} onClick={() => download('reply')}>{t.download}</button>}</div>
              : writing ? <div role="status"><h2>{t.writing}</h2><p>{t.writingText}</p></div>
              : <div><h2>{t.received}</h2><p>{t.receivedText(f.date(new Date(reading.submitted_at!)))}</p></div>}
        </div>
      </div></section>}

      {paid && files.length > 0 && <section className="band"><div className="wrap"><h2>{t.files}</h2>
        <ul className="files">{files.map((x) => <li key={x.id}><span>{x.title}</span><button className="btn quiet" disabled={busy} onClick={() => download(x.id)}>{t.download}</button></li>)}</ul><p className="fine">{t.filesNote}</p></div></section>}

      {(paid || order.status === 'pending') && !order.has_account && link && <section className="band lavender"><div className="wrap split">
        <h2>{t.keepTitle}</h2>
        <div><p>{t.keepText}</p><div className="row gap-s">
          <button className="btn" onClick={() => act(() => navigator.clipboard.writeText(link).catch(() => { throw new Error() }), () => setNote(t.copied))}>{t.copy}</button>
          {auth === 'in' ? <button className="btn quiet" disabled={busy} onClick={() => act(() => callStore('store-order', { action: 'claim', ...orderKeys(id) }), load)}>{t.claim}</button> : <Link className="btn quiet" to="account">{t.signIn}</Link>}
        </div></div>
      </div></section>}
    </>
  )
}
