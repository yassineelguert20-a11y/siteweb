/**
 * GET  -> { ready: [product ids that can be paid through Shopify now] }.
 * POST { product_id, seen_price, country? } -> creates our order and a Shopify cart; returns Shopify's own checkoutUrl.
 * The price always comes from the products table and must equal the Shopify price.
 */
import { currentUser, db, env, json, markUnpaid, must, type Order, readJson, Refusal, serve, sha256 } from '../_shared/core.ts'
import { matching, shopifySet, storefront, variants } from '../_shared/shopify.ts'

/** Countries the shop sells to that can be chosen in advance on Shopify's page. */
const countries = ['SA', 'AE', 'MA']
const site = (env('SITE_URL') || 'https://www.shefaes.com').replace(/\/$/, '')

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
  const [found, user, list] = await Promise.all([
    db.from('products').select('id, name, price, currency').eq('id', String(body.product_id)).eq('active', true).maybeSingle(), currentUser(req), variants(),
  ])
  const product = must(found)
  if (!product) throw new Refusal('product_unavailable', 404)
  const amount = Number(product.price).toFixed(2)
  if (Number(body.seen_price).toFixed(2) !== amount) throw new Refusal('price_changed', 409)
  const variant = matching(list, product)
  if (!variant) throw new Refusal('payments_off', 503)

  // An order in an account needs no link on Shopify's page. Only a guest gets one, as her way back.
  // The email is Shopify's job: a guest gives it there once, and the webhook copies it to the order.
  const email = user?.email?.toLowerCase(), country = countries.find((c) => c === body.country)
  const id = crypto.randomUUID(), secret = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, '0')).join('')
  const [order, cart] = await Promise.allSettled([
    (async () => must(await db.from('orders').insert({
      id, user_id: user?.id ?? null, customer_email: email ?? null, product_id: product.id, product_name: product.name,
      amount, currency: product.currency, mode: 'live', provider: 'shopify', access_hash: await sha256(secret),
    }).select('*').single()) as Order)(),
    storefront('mutation($input: CartInput!) @inContext(language: AR) { cartCreate(input: $input) { cart { checkoutUrl } userErrors { message } } }', {
      input: {
        lines: [{ merchandiseId: variant.id, quantity: 1, ...(user ? {} : { attributes: [{ key: 'رابط طلبك في SHE FAE', value: `${site}/#order-${id}.${secret}` }] }) }],
        attributes: [{ key: 'shefae_order', value: id }], buyerIdentity: { ...(email ? { email } : {}), ...(country ? { countryCode: country } : {}) },
      },
    }),
  ])
  if (order.status === 'rejected') throw order.reason
  const r = cart.status === 'fulfilled' ? cart.value.cartCreate : null
  if (!r?.cart?.checkoutUrl) {
    await markUnpaid(order.value, 'failed')
    throw cart.status === 'rejected' ? cart.reason : new Error(`shopify cart: ${r?.userErrors?.[0]?.message ?? 'no checkout'}`)
  }
  return json({ order_id: id, secret, checkout_url: r.cart.checkoutUrl })
})
