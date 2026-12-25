/**
 * GET  -> public checkout settings { ready, clientId, mode }.
 * POST { product_id, email, seen_price } -> creates our order and the PayPal order.
 * The price always comes from the products table; what the browser sends is only compared with it.
 */
import { clientId, currentUser, db, json, markUnpaid, mode, must, type Order, paypal, paypalReady, readJson, Refusal, serve, sha256 } from '../_shared/store.ts'

serve(async (req) => {
  if (req.method === 'GET') return json(paypalReady() ? { ready: true, clientId, mode } : { ready: false })
  const body = await readJson(req)
  if (!paypalReady()) throw new Refusal('payments_off', 503)

  const product = must(await db.from('products').select('id, name, price, currency').eq('id', String(body.product_id)).eq('active', true).maybeSingle())
  if (!product) throw new Refusal('product_unavailable', 404)
  const amount = Number(product.price).toFixed(2)
  if (Number(body.seen_price).toFixed(2) !== amount) throw new Refusal('price_changed', 409)

  const user = await currentUser(req)
  const email = String(body.email || user?.email || '').trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Refusal('email')

  const secret = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const order = must(await db.from('orders').insert({
    user_id: user?.id ?? null, customer_email: email, product_id: product.id, product_name: product.name,
    amount, currency: product.currency, mode, access_hash: await sha256(secret),
  }).select('*').single()) as Order

  const money = { currency_code: product.currency, value: amount }
  const created = await paypal('POST', '/v2/checkout/orders', JSON.stringify({
    intent: 'CAPTURE',
    purchase_units: [{
      reference_id: product.id, custom_id: order.id, invoice_id: order.id, description: product.name.slice(0, 127),
      amount: { ...money, breakdown: { item_total: money } },
      items: [{ name: product.name.slice(0, 127), quantity: '1', unit_amount: money, category: 'DIGITAL_GOODS' }],
    }],
    application_context: { brand_name: 'SHE FAE', shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW' },
  }), { 'PayPal-Request-Id': order.id }).catch(async (e) => { await markUnpaid(order, 'failed'); throw e })
  if (!created.ok) {
    await markUnpaid(order, 'failed')
    throw new Error(`paypal create ${created.status} ${created.data.details?.[0]?.issue ?? created.data.name ?? ''}`)
  }
  must(await db.from('orders').update({ paypal_order_id: created.data.id }).eq('id', order.id))
  return json({ order_id: order.id, secret, paypal_order_id: created.data.id })
})
