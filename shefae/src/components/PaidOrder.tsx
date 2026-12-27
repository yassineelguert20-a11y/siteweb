import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import { callStore, errorCode, isDoor, orderKeys, unwatch, watched, type OrderView } from '../services/store'

const SOON = 40 * 60_000 // a payment that has just started: look often

/** Leads a buyer back to an order she has paid for but not finished, wherever she is on the site. */
export function PaidOrder({ page }: { page: string }) {
  const t = useT().order.waiting
  const [order, setOrder] = useState<OrderView['order'] | null>(null)
  const [hidden, setHidden] = useState('')
  useEffect(() => {
    let live = true, looking = false
    const look = async () => {
      if (looking || document.hidden) return
      looking = true
      let found: OrderView['order'] | null = null
      for (const { id, at } of watched()) {
        try {
          const v = await callStore<OrderView>('store-order', { action: 'view', ...orderKeys(id) })
          if (v.order.status === 'paid' && v.reading?.status === 'awaiting_details') { found = v.order; break }
          if (v.order.status === 'paid' || v.order.status === 'refunded' || Date.now() - at > 3 * 86400_000) unwatch(id)
        } catch (e) { if (errorCode(e) === 'not_found') unwatch(id) }
      }
      looking = false
      if (live) setOrder(found)
    }
    look()
    const every = setInterval(() => { if (page !== 'checkout' && page !== 'order' && watched().some((w) => Date.now() - w.at < SOON)) look() }, 12_000)
    document.addEventListener('visibilitychange', look); addEventListener('pageshow', look)
    return () => { live = false; clearInterval(every); document.removeEventListener('visibilitychange', look); removeEventListener('pageshow', look) }
  }, [page])
  if (!order || page === 'order' || hidden === order.id) return null
  return (
    <aside className="paid-order" role="status"><div className="wrap">
      <p><strong>{t.title(order.product_name)}</strong> {isDoor({ id: order.product_id }) ? t.test : t.reading}</p>
      <Link className="btn" to={`order-${order.id}`}>{isDoor({ id: order.product_id }) ? t.openTest : t.openReading}</Link>
      <button type="button" className="text-btn" onClick={() => setHidden(order.id)}>{t.later}</button>
    </div></aside>
  )
}
