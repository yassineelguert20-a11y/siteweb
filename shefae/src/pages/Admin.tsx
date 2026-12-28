import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import { useAuth } from '../services/auth'
import { callStore, errorCode, type OrderStatus, type ReadingStatus } from '../services/store'
import { PageHead } from '../components/PageHead'
import { Price } from '../components/Price'
import { ReviewList } from './Review'

interface Order { id: string; customer_email: string; product_name: string; amount: number; currency: string; mode: 'sandbox' | 'live'; status: OrderStatus; created_at: string; paid_at: string | null; reading: { status: ReadingStatus; submitted_at: string | null } | null }
interface Person { id: string; email: string; name: string | null; created_at: string; last_seen: string | null; orders: number; spent: number }
interface Item { id: string; name: string; description: string; price: number; currency: string; active: boolean }
interface Data { people: Person[]; orders: Order[]; messages: { id: number; name: string; email?: string | null; message: string; created_at: string }[]; products: Item[]; sales: { amount: number; at: string }[]; visits?: { day: string; people: number }[] }

const TABS = ['home', 'readings', 'orders', 'people', 'products', 'messages'] as const
const PROMISE = 48 * 36e5 // the payment page promises the reading within 48 hours
const open = (o: Order) => o.status === 'paid' && !!o.reading && (o.reading.status === 'pending' || o.reading.status === 'in_progress')
const since = (at: string, days: number) => Date.now() - Date.parse(at) < days * 864e5
const sum = (list: { amount: number }[]) => list.reduce((s, x) => s + x.amount, 0)

/** Visitors: three totals and a bar for each of the last 14 days. Days are Casablanca days, as the counter saves them. */
function Visits({ rows }: { rows: { day: string; people: number }[] }) {
  const t = useT().admin.visits, f = useFormat()
  const by = new Map(rows.map((r) => [r.day, r.people]))
  const now = new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca' }).format(new Date())}T12:00:00`)
  const days = Array.from({ length: 30 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - i); return { d, n: by.get(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`) ?? 0 } })
  const total = (n: number) => days.slice(0, n).reduce((s, x) => s + x.n, 0), last = days.slice(0, 14).reverse(), top = Math.max(1, ...last.map((x) => x.n))
  return (
    <section className="adm-visits"><h2>{t.title}</h2>
      {!rows.length ? <p>{t.none}</p> : <>
        <dl className="adm-numbers">{([[t.today, 1], [t.week, 7], [t.month, 30]] as const).map(([name, n]) => <div key={n}><dt>{name}</dt><dd>{total(n)}</dd></div>)}</dl>
        <h3>{t.days}</h3>
        <ol className="adm-bars">{last.map(({ d, n }) => <li key={+d} title={f.day(d)}><span className="sr">{f.day(d)}، {t.people(n)}</span><b aria-hidden="true">{n}</b><i aria-hidden="true" style={{ height: `${(n / top) * 110}px` }} /><small aria-hidden="true">{d.getDate()}</small></li>)}</ol>
        <p className="fine">{t.note(f.date(new Date(`${rows[rows.length - 1].day}T12:00:00`)))}</p></>}
    </section>
  )
}

function OrderRow({ o }: { o: Order }) {
  const t = useT().admin, f = useFormat()
  const [text, setText] = useState<string | null>(null)
  const [note, setNote] = useState({ text: '', bad: false })
  const [busy, setBusy] = useState(false)
  const left = open(o) && o.reading!.submitted_at ? Math.ceil((Date.parse(o.reading!.submitted_at) + PROMISE - Date.now()) / 36e5) : null
  const show = async () => {
    if (text !== null) return setText(null)
    setBusy(true); setNote({ text: '', bad: false })
    try { setText((await callStore<{ reply: string | null }>('admin', { action: 'reading', order_id: o.id })).reply ?? '') } catch { setNote({ text: t.failed, bad: true }) }
    setBusy(false)
  }
  const again = async () => {
    setBusy(true); setNote({ text: t.sending, bad: false })
    try { await callStore('reading-email', { order_id: o.id, again: true }); setNote({ text: t.sent, bad: false }) } catch { setNote({ text: t.notSent, bad: true }) }
    setBusy(false)
  }
  const done = o.status === 'paid' && o.reading?.status === 'completed'
  return (
    <li>
      <div className="adm-row">
        <div><strong>{o.product_name}</strong><span className="fine"><bdi dir="ltr">{o.customer_email}</bdi></span></div>
        <span className="fine">{f.full(new Date(o.paid_at ?? o.created_at))}</span>
        <Price amount={o.amount} currency={o.currency} />
        <div className="adm-tags"><span className="tag">{o.status === 'paid' && o.reading ? t.stage[o.reading.status] : t.status[o.status]}</span>
          {o.mode === 'sandbox' ? <span className="tag">{t.test}</span> : left !== null && <span className={`tag ${left <= 12 ? 'todo' : ''}`}>{left > 0 ? t.hoursLeft(left) : t.late}</span>}</div>
      </div>
      {(open(o) || done) && <div className="row adm-actions">
        {open(o) && <Link className="more" to="admin-readings">{t.write}</Link>}
        {done && <button className="text-btn" disabled={busy} onClick={show}>{text !== null ? t.hide : t.show}</button>}
        {done && o.mode === 'live' && <button className="text-btn" disabled={busy} onClick={again}>{t.again}</button>}
        <span role="status" className={note.bad ? 'error' : 'fine'}>{note.text}</span></div>}
      {text !== null && <p className="adm-text">{text.replace(/^## /gm, '')}</p>}
    </li>
  )
}

function PersonRow({ p }: { p: Person }) {
  const t = useT().admin, f = useFormat()
  return <li><div className="adm-row">
    <div><strong>{p.name ?? <bdi dir="ltr">{p.email}</bdi>}</strong>{p.name && <span className="fine"><bdi dir="ltr">{p.email}</bdi></span>}</div>
    <span className="fine">{t.joined(f.date(new Date(p.created_at)))}</span>
    <span className="fine">{p.last_seen ? t.seen(f.date(new Date(p.last_seen))) : t.never}</span>
    <div className="adm-tags">{p.orders > 0 && <span className="tag">{t.bought(p.orders)}</span>}</div>
  </div></li>
}

function ProductForm({ item }: { item: Item }) {
  const t = useT().admin
  const [v, setV] = useState(item)
  const [kept, setKept] = useState(item)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState({ text: '', bad: false })
  const set = (p: Partial<Item>) => { setV({ ...v, ...p }); setNote({ text: '', bad: false }) }
  const same = v.name === kept.name && v.description === kept.description && v.active === kept.active
  const save = async () => {
    setBusy(true); setNote({ text: t.saving, bad: false })
    try { await callStore('admin', { action: 'product_save', id: v.id, name: v.name, description: v.description, active: v.active }); setKept(v); setNote({ text: t.saved, bad: false }) } catch { setNote({ text: t.notSaved, bad: true }) }
    setBusy(false)
  }
  return (
    <li><form className="adm-product" onSubmit={(e) => { e.preventDefault(); save() }}>
      <div className="adm-price"><Price amount={v.price} currency={v.currency} /><span className="tag">{kept.active ? t.visible : t.hidden}</span></div>
      <div className="field"><label htmlFor={`n-${v.id}`}>{t.name}</label><input id={`n-${v.id}`} type="text" maxLength={80} value={v.name} onChange={(e) => set({ name: e.target.value })} /></div>
      <div className="field"><label htmlFor={`d-${v.id}`}>{t.description}</label><textarea id={`d-${v.id}`} rows={3} maxLength={500} value={v.description} onChange={(e) => set({ description: e.target.value })} /></div>
      <div className="check"><input id={`a-${v.id}`} type="checkbox" checked={v.active} onChange={(e) => set({ active: e.target.checked })} /><label htmlFor={`a-${v.id}`}>{t.visible}</label></div>
      <div className="row"><button className="btn" disabled={busy || same}>{t.save}</button><span role="status" className={note.bad ? 'error' : 'fine'}>{note.text}</span></div>
    </form></li>
  )
}

export function Admin({ param }: { param: string }) {
  const all = useT(), t = all.admin, f = useFormat(), { status, account } = useAuth()
  const [data, setData] = useState<Data | null>(null)
  const [at, setAt] = useState(0)
  const [asked, setAsked] = useState(0)
  const [error, setError] = useState('')
  const [find, setFind] = useState('')
  const [paid, setPaid] = useState(true)
  const tab = TABS.find((x) => x === param) ?? 'home'
  const load = useCallback(() => { setError(''); callStore<{ count: number }>('reading-question', { action: 'count' }).then((r) => setAsked(r.count), () => {}); return callStore<Data>('admin', { action: 'overview' }).then((d) => { setData(d); setAt(Date.now()) }, (e) => setError(errorCode(e))) }, [])
  useEffect(() => { if (account) load(); else setData(null) }, [account?.id, load])
  // Coming back from another tab shows fresh orders.
  useEffect(() => { if (account && at && Date.now() - at > 30_000) load(); setFind('') }, [tab])

  if (status === 'loading') return <PageHead tone="lavender" title={t.title}><p role="status" className="loading">{t.loading}</p></PageHead>
  if (!account) return <PageHead tone="lavender" title={t.title} lead={all.review.denied}><Link className="btn" to="account">{all.review.signIn}</Link></PageHead>
  if (error === 'not_found') return <PageHead tone="lavender" title={t.title} lead={all.review.denied} />

  const has = (...v: (string | null)[]) => !find.trim() || v.some((x) => x?.toLowerCase().includes(find.trim().toLowerCase()))
  const list = (rows: ReactNode[]) => (rows.length ? <ul className="adm-list">{rows}</ul> : <p>{t.none}</p>)
  const search = <div className="field adm-search"><label htmlFor="adm-find">{t.search}</label><input id="adm-find" type="search" value={find} onChange={(e) => setFind(e.target.value)} /></div>
  const body = (d: Data) => {
    const settled = d.orders.filter((o) => ['paid', 'pending', 'refunded'].includes(o.status))
    if (tab === 'home') {
      const waiting = d.orders.filter((o) => open(o) && o.mode === 'live').length, month = d.sales.filter((s) => since(s.at, 30))
      return <>
        <dl className="adm-numbers">
          <div><dt>{t.numbers.waiting}</dt><dd>{waiting + asked}</dd><dd className="fine"><Link to="admin-readings">{t.write}</Link></dd></div>
          <div><dt>{t.numbers.month}</dt><dd><Price amount={sum(month)} currency="USD" /></dd><dd className="fine">{t.numbers.sales(month.length)}</dd></div>
          <div><dt>{t.numbers.total}</dt><dd><Price amount={sum(d.sales)} currency="USD" /></dd><dd className="fine">{t.numbers.sales(d.sales.length)}</dd></div>
          <div><dt>{t.numbers.people}</dt><dd>{d.people.length}</dd><dd className="fine">{t.numbers.week(d.people.filter((p) => since(p.created_at, 7)).length)}</dd></div>
        </dl>
        {d.visits && <Visits rows={d.visits} />}
        <div className="adm-title"><h2>{t.lastOrders}</h2><Link className="more" to="admin-orders">{t.all}</Link></div>
        {list(settled.filter((o) => o.mode === 'live').slice(0, 5).map((o) => <OrderRow key={o.id} o={o} />))}
        <div className="adm-title"><h2>{t.lastPeople}</h2><Link className="more" to="admin-people">{t.all}</Link></div>
        {list(d.people.slice(0, 5).map((p) => <PersonRow key={p.id} p={p} />))}
      </>
    }
    if (tab === 'orders') return <>
      <div className="adm-tools">{search}<div className="row" role="group" aria-label={t.tabs.orders}>{[true, false].map((x) => <button key={String(x)} className={`btn ${paid === x ? '' : 'quiet'}`} aria-pressed={paid === x} onClick={() => setPaid(x)}>{x ? t.paidOnly : t.unfinished}</button>)}</div></div>
      {!paid && <p className="fine">{t.unfinishedNote}</p>}
      {list((paid ? settled : d.orders.filter((o) => !settled.includes(o))).filter((o) => has(o.customer_email, o.product_name)).map((o) => <OrderRow key={o.id} o={o} />))}
    </>
    if (tab === 'people') return <><div className="adm-tools">{search}</div>{list(d.people.filter((p) => has(p.email, p.name)).map((p) => <PersonRow key={p.id} p={p} />))}</>
    if (tab === 'products') return <><p className="fine">{t.priceNote}</p>{list(d.products.map((p) => <ProductForm key={p.id} item={p} />))}</>
    return list(d.messages.map((m) => <li key={m.id}><strong>{m.name}</strong><span className="fine"> {f.full(new Date(m.created_at))}</span>{m.email && <> <a className="more" href={`mailto:${m.email}`}><bdi dir="ltr">{m.email}</bdi></a></>}<p className="adm-text">{m.message}</p></li>))
  }
  return (
    <>
      <section className="page-head lavender adm-head"><div className="wrap"><h1>{t.title}</h1>
        <nav aria-label={t.title}><ul>{TABS.map((x) => <li key={x}><Link to={x === 'home' ? 'admin' : `admin-${x}`} aria-current={tab === x ? 'page' : undefined}>{t.tabs[x]}</Link></li>)}</ul></nav></div></section>
      <section className="band adm"><div className="wrap">
        {tab === 'readings' ? <ReviewList /> : <>
          <div className="row adm-refresh"><button className="text-btn" onClick={load}>{t.refresh}</button>{at > 0 && <span className="fine">{t.updated(f.moment(at))}</span>}</div>
          {error && <p role="alert" className="error">{t.failed}</p>}
          {data ? body(data) : !error && <p role="status" className="loading">{t.loading}</p>}</>}
      </div></section>
    </>
  )
}
