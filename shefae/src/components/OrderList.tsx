import { useCallback, useEffect, useState } from 'react'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import { callStore, orderKeys, savedOrders, type OrderStatus, type ReadingStatus } from '../services/store'
import { supabase } from '../services/supabase'
import { Price } from './Price'

interface Row { id: string; product_name: string; amount: number; currency: string; status: OrderStatus; created_at: string; stage?: ReadingStatus }

/** Orders of the signed-in customer. RLS returns her own rows only. */
export function OrderList() {
  const all = useT(), t = all.order, f = useFormat()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [loose, setLoose] = useState<string[]>([])
  const load = useCallback(async () => {
    setFailed(false)
    const [o, r] = await Promise.all([
      supabase!.from('orders').select('id, product_name, amount, currency, status, created_at').in('status', ['pending', 'paid', 'refunded']).order('created_at', { ascending: false }),
      supabase!.from('reading_requests').select('order_id, status'),
    ])
    if (o.error || r.error) return setFailed(true)
    const stage = new Map(r.data.map((x) => [x.order_id, x.status]))
    setRows(o.data.map((x) => ({ ...x, stage: stage.get(x.id) })))
    // Paid guest orders kept in this browser can be moved into the account.
    const mine = new Set(o.data.map((x) => x.id)), found: string[] = []
    for (const id of Object.keys(savedOrders()).filter((x) => !mine.has(x)).slice(-20)) {
      try { const v = await callStore<{ order: { status: string; has_account: boolean } }>('store-order', { action: 'view', ...orderKeys(id) }); if (!v.order.has_account && ['paid', 'pending'].includes(v.order.status)) found.push(id) } catch { /* not reachable now */ }
    }
    setLoose(found)
  }, [])
  useEffect(() => { load() }, [load])
  const claim = async () => { for (const id of loose) await callStore('store-order', { action: 'claim', ...orderKeys(id) }).catch(() => {}); setLoose([]); load() }
  if (failed) return <p role="alert">{t.listFailed} <button className="text-btn" onClick={load}>{all.journal.retry}</button></p>
  if (!rows) return <p role="status" className="loading">{all.journal.loading}</p>
  return (
    <>
      {loose.length > 0 && <div className="notice move"><p>{t.loose}</p><button className="btn quiet" onClick={claim}>{t.claim}</button></div>}
      {!rows.length && <p>{t.none} <Link to="shop">{all.shop.visit}</Link></p>}
      <ul className="order-list">{rows.map((x) => (
        <li key={x.id}><Link to={`order-${x.id}`}><strong>{x.product_name}</strong><span>{f.date(new Date(x.created_at))}</span><span><Price amount={x.amount} currency={x.currency} /></span>
          <span className={`tag ${x.stage === 'awaiting_details' ? 'todo' : ''}`}>{x.status === 'paid' && x.stage ? t.stages[x.stage].title : t.short[x.status]}</span></Link></li>
      ))}</ul>
    </>
  )
}
