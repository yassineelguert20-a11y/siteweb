/**
 * Called by Shopify for "Order payment" and "Order update". Nothing is read before the signature is checked.
 * An order is unlocked only when Shopify says it is paid and it really contains the service that was ordered.
 */
import { db, env, findOrder, json, must, Refusal, serve } from '../_shared/core.ts'
import { shop, shopifySet, sku } from '../_shared/shopify.ts'

const status: Record<string, string> = { paid: 'COMPLETED', partially_refunded: 'PARTIALLY_REFUNDED', refunded: 'REFUNDED', pending: 'PENDING', authorized: 'PENDING', voided: 'VOIDED' }

async function signed(raw: string, given: string) {
  const enc = new TextEncoder(), key = await crypto.subtle.importKey('raw', enc.encode(env('SHOPIFY_WEBHOOK_SECRET')), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify'])
  try { return await crypto.subtle.verify('HMAC', key, Uint8Array.from(atob(given), (c) => c.charCodeAt(0)), enc.encode(raw)) } catch { return false }
}

// deno-lint-ignore no-explicit-any
async function handle(o: any): Promise<string> {
  const ours = await findOrder((o.note_attributes ?? []).find((a: { name: string }) => a.name === 'shefae_order')?.value)
  if (!ours || ours.provider !== 'shopify') return 'not ours' // a normal order of the shop
  if (o.test) return 'test order'
  if (!(o.line_items ?? []).some((l: { sku: string; quantity: number }) => l.sku === sku(ours.product_id) && l.quantity > 0)) return 'other product'
  const s = status[o.financial_status]
  if (!s) return 'ignored'
  const total = o.total_price_set?.shop_money ?? { amount: o.total_price, currency_code: o.currency }
  return must(await db.rpc('record_shopify', { p_order: ours.id, p_shopify: String(o.id), p_status: s, p_paid: total.amount, p_currency: total.currency_code, p_email: o.email ?? null })) as string
}

serve(async (req) => {
  if (req.method !== 'POST') throw new Refusal('method', 405)
  if (!shopifySet()) throw new Refusal('payments_off', 503)
  const raw = await req.text()
  if (!(await signed(raw, req.headers.get('x-shopify-hmac-sha256') ?? '')) || req.headers.get('x-shopify-shop-domain') !== shop) throw new Refusal('signature', 401)
  const topic = req.headers.get('x-shopify-topic') ?? '', key = req.headers.get('x-shopify-webhook-id')
  if (!key || !/^orders\/(paid|updated)$/.test(topic)) return json({ result: 'ignored' })
  let o
  try { o = JSON.parse(raw) } catch { throw new Refusal('invalid') }

  const id = `shopify:${key}`
  must(await db.from('paypal_events').upsert({ id, type: topic }, { onConflict: 'id', ignoreDuplicates: true }))
  if (must(await db.from('paypal_events').select('processed_at').eq('id', id).single())!.processed_at) return json({ duplicate: true })
  const result = await handle(o) // an error answers 500 and Shopify sends the event again
  must(await db.from('paypal_events').update({ processed_at: new Date().toISOString(), result }).eq('id', id))
  return json({ result })
})
