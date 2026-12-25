/**
 * Called by PayPal. Every event is verified with PayPal's signature service, logged once by its id,
 * and then the payment is read again from PayPal: the event's own numbers are never trusted.
 */
import { db, findOrder, json, must, paypal, paypalReady, recordCapture, Refusal, serve, settle } from '../_shared/store.ts'

const header = { auth_algo: 'paypal-auth-algo', cert_url: 'paypal-cert-url', transmission_id: 'paypal-transmission-id', transmission_sig: 'paypal-transmission-sig', transmission_time: 'paypal-transmission-time' }

// deno-lint-ignore no-explicit-any
async function handle(event: any): Promise<string> {
  const r = event.resource ?? {}
  if (event.event_type === 'CHECKOUT.ORDER.APPROVED') {
    // The buyer approved but may have closed the page before the capture.
    const order = await findOrder(r.purchase_units?.[0]?.custom_id)
    if (!order || order.paypal_order_id !== r.id) return 'not ours'
    return order.status === 'paid' || order.status === 'refunded' ? order.status : await settle(order, true)
  }
  if (!/^PAYMENT\.CAPTURE\./.test(event.event_type)) return 'ignored'
  // Refund events carry the refund; its "up" link names the capture.
  const up = (r.links ?? []).find((l: { rel: string; href: string }) => l.rel === 'up' && /\/payments\/captures\//.test(l.href))
  const captureId = up ? up.href.split('/').pop() : r.id
  const c = await paypal('GET', `/v2/payments/captures/${encodeURIComponent(captureId)}`)
  if (!c.ok) throw new Error(`paypal capture ${c.status}`)
  const order = await findOrder(c.data.custom_id)
  if (!order) return 'not ours'
  const paypalOrder = c.data.supplementary_data?.related_ids?.order_id ?? order.paypal_order_id
  const status = event.event_type === 'PAYMENT.CAPTURE.REVERSED' ? 'REVERSED' : c.data.status
  return recordCapture(order, paypalOrder, { id: c.data.id, status, amount: c.data.amount })
}

serve(async (req) => {
  if (req.method !== 'POST') throw new Refusal('method', 405)
  const webhookId = (Deno.env.get('PAYPAL_WEBHOOK_ID') ?? '').trim()
  if (!paypalReady() || !webhookId) throw new Refusal('payments_off', 503)
  const raw = await req.text()
  const proof: Record<string, string> = { webhook_id: webhookId }
  for (const [key, name] of Object.entries(header)) {
    const v = req.headers.get(name)
    if (!v) throw new Refusal('signature', 401)
    proof[key] = v
  }
  let event
  try { event = JSON.parse(raw) } catch { throw new Refusal('invalid') }
  if (typeof event?.id !== 'string' || typeof event?.event_type !== 'string') throw new Refusal('invalid')

  // PayPal signs the exact bytes, so the raw text goes back unchanged.
  const check = await paypal('POST', '/v1/notifications/verify-webhook-signature', `${JSON.stringify(proof).slice(0, -1)},"webhook_event":${raw}}`)
  if (!check.ok) throw new Error(`paypal signature check ${check.status}`)
  if (check.data.verification_status !== 'SUCCESS') throw new Refusal('signature', 401)

  must(await db.from('paypal_events').upsert({ id: event.id, type: event.event_type }, { onConflict: 'id', ignoreDuplicates: true }))
  const seen = must(await db.from('paypal_events').select('processed_at').eq('id', event.id).single())
  if (seen!.processed_at) return json({ duplicate: true })

  const result = await handle(event) // an error answers 500 and PayPal sends the event again
  must(await db.from('paypal_events').update({ processed_at: new Date().toISOString(), result }).eq('id', event.id))
  return json({ result })
})
