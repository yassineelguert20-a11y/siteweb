/**
 * GET  -> { ready: [product ids that can be paid through Shopify now] }.
 * POST { product_id, email, seen_price } -> creates our order and a Shopify cart; returns Shopify's own checkoutUrl.
 * The price always comes from the products table and must equal the Shopify price.
 */
import { currentUser, db, env, json, markUnpaid, must, type Order, readJson, Refusal, serve, sha256 } from '../_shared/core.ts'
import { matching, shopifySet, storefront, variants } from '../_shared/shopify.ts'

const site = (env('SITE_URL') || 'https://shefae.vercel.app').replace(/\/$/, '')

serve(async (req) => {
  if (req.method === 'GET') {
    if (!shopifySet()) return json({ ready: [], missing: 'settings' })
    try {
      const [list, products] = [await variants(), must(await db.from('products').select('id, price, currency').eq('active', true)) ?? []]
      return json({ ready: products.filter((p) => matching(list, p)).map((p) => p.id), ...(list.length ? {} : { missing: 'product' }) })
    } catch (e) { console.error((e as Error).message); return json({ ready: [], missing: 'connection' }) }
  }
  const body = await readJson(req)
  if (!shopifySet()) throw new Refusal('payments_off', 503)
  const product = must(await db.from('products').select('id, name, price, currency').eq('id', String(body.product_id)).eq('active', true).maybeSingle())
  if (!product) throw new Refusal('product_unavailable', 404)
  const amount = Number(product.price).toFixed(2)
  if (Number(body.seen_price).toFixed(2) !== amount) throw new Refusal('price_changed', 409)
  const user = await currentUser(req)
  const email = String(body.email || user?.email || '').trim().toLowerCase()
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Refusal('email')
  const variant = matching(await variants(), product)
  if (!variant) throw new Refusal('payments_off', 503)

  const secret = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const order = must(await db.from('orders').insert({
    user_id: user?.id ?? null, customer_email: email, product_id: product.id, product_name: product.name,
    amount, currency: product.currency, mode: 'live', provider: 'shopify', access_hash: await sha256(secret),
  }).select('*').single()) as Order
  try {
    const { cartCreate: r } = await storefront('mutation($input: CartInput!) @inContext(language: AR) { cartCreate(input: $input) { cart { checkoutUrl } userErrors { message } } }', {
      input: {
        lines: [{ merchandiseId: variant.id, quantity: 1, attributes: [{ key: 'رابط طلبك في SHE FAE', value: `${site}/#order-${order.id}.${secret}` }] }],
        attributes: [{ key: 'shefae_order', value: order.id }], buyerIdentity: { email },
      },
    })
    if (!r?.cart?.checkoutUrl) throw new Error(`shopify cart: ${r?.userErrors?.[0]?.message ?? 'no checkout'}`)
    return json({ order_id: order.id, secret, checkout_url: r.cart.checkoutUrl })
  } catch (e) { await markUnpaid(order, 'failed'); throw e }
})
