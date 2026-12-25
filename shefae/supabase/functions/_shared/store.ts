/** Shared by every store function. Secrets are read from Supabase Edge Function secrets only. */
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const env = (k: string) => (Deno.env.get(k) ?? '').trim()

/** Service role: bypasses RLS, so every handler must check who is asking. Never sent to the browser. */
export const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false, autoRefreshToken: false } })

// ── HTTP ────────────────────────────────────────────────────────────────────
const cors = {
  'Access-Control-Allow-Origin': '*', // no cookies are used; access depends on the token or order secret
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
}
export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } })

/** An expected refusal. The code is translated by the website. */
export class Refusal extends Error {
  constructor(public code: string, public status = 400) { super(code) }
}
export const serve = (handler: (req: Request) => Promise<Response>) => Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  try { return await handler(req) } catch (e) {
    if (e instanceof Refusal) return json({ error: e.code }, e.status)
    console.error(e instanceof Error ? e.message : 'unknown error') // no personal data in logs
    return json({ error: 'server' }, 500)
  }
})
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  if (req.method !== 'POST') throw new Refusal('method', 405)
  const text = await req.text()
  if (text.length > 60_000) throw new Refusal('too_large', 413)
  try { const v = JSON.parse(text); if (v && typeof v === 'object') return v } catch { /* below */ }
  throw new Refusal('invalid')
}
/** Database errors stop the request instead of being mistaken for "no rows". */
export function must<T>(r: { data: T; error: { message: string } | null }): T {
  if (r.error) throw new Error(`database: ${r.error.message}`)
  return r.data
}

// ── Who is asking ───────────────────────────────────────────────────────────
export async function currentUser(req: Request) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /i, '')
  if (!token || token.split('.').length !== 3) return null
  const { data } = await db.auth.getUser(token)
  return data.user
}
export async function sha256(text: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
export interface Order {
  id: string; user_id: string | null; customer_email: string; product_id: string; product_name: string; amount: number; currency: string
  paypal_order_id: string | null; mode: string; status: string; access_hash: string; created_at: string; paid_at: string | null
}
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
export async function findOrder(id: unknown): Promise<Order | null> {
  if (typeof id !== 'string' || !uuid.test(id)) return null
  return must(await db.from('orders').select('*').eq('id', id).maybeSingle()) as Order | null
}
/** The order, only for its account or for whoever holds its secret link. Otherwise "not found". */
export async function authorizedOrder(req: Request, body: Record<string, unknown>) {
  const order = await findOrder(body.order_id)
  if (!order) throw new Refusal('not_found', 404)
  const bySecret = typeof body.secret === 'string' && body.secret.length === 64 && (await sha256(body.secret)) === order.access_hash
  const user = await currentUser(req)
  if (!bySecret && !(user && user.id === order.user_id)) throw new Refusal('not_found', 404)
  return { order, user, bySecret }
}

// ── PayPal ──────────────────────────────────────────────────────────────────
export const mode = env('PAYPAL_MODE').toLowerCase() === 'live' ? 'live' : 'sandbox'
export const clientId = env('PAYPAL_CLIENT_ID')
export const paypalReady = () => !!(clientId && env('PAYPAL_CLIENT_SECRET'))
const base = mode === 'live' ? 'https://api-m.paypal.com' : env('PAYPAL_TEST_BASE') || 'https://api-m.sandbox.paypal.com'

let token = { value: '', until: 0 }
async function accessToken() {
  if (token.value && Date.now() < token.until) return token.value
  const res = await fetch(`${base}/v1/oauth2/token`, {
    method: 'POST', body: 'grant_type=client_credentials', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Basic ${btoa(`${clientId}:${env('PAYPAL_CLIENT_SECRET')}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' },
  })
  if (!res.ok) { await res.body?.cancel(); throw new Error(`paypal sign-in ${res.status}: check PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET and PAYPAL_MODE`) }
  const t = await res.json()
  token = { value: t.access_token, until: Date.now() + (t.expires_in - 120) * 1000 }
  return token.value
}
// deno-lint-ignore no-explicit-any
export async function paypal(method: string, path: string, body?: string, headers: Record<string, string> = {}): Promise<{ ok: boolean; status: number; data: any }> {
  if (!paypalReady()) throw new Refusal('payments_off', 503)
  const res = await fetch(base + path, {
    method, body, signal: AbortSignal.timeout(25_000),
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json', Prefer: 'return=representation', ...headers },
  })
  return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) }
}

const same = (a: { value?: string; currency_code?: string } | undefined, o: Order) =>
  !!a && Number(a.value).toFixed(2) === Number(o.amount).toFixed(2) && a.currency_code === o.currency

/** Records a capture as reported by PayPal. The SQL function compares amount, currency and order once more. */
export async function recordCapture(o: Order, paypalOrder: string, c: { id: string; status: string; amount: { value: string; currency_code: string } }, payer?: string): Promise<string> {
  const result = must(await db.rpc('record_capture', {
    p_order: o.id, p_paypal_order: paypalOrder, p_capture: c.id, p_status: c.status,
    p_amount: c.amount.value, p_currency: c.amount.currency_code, p_payer_email: payer ?? null,
  })) as string
  if (/mismatch|not_found/.test(result)) throw new Error(`capture refused: ${result}`)
  return result
}

/** Moves an unpaid order to a new status. Paid, pending and refunded orders are left alone. */
export async function markUnpaid(o: Order, status: 'failed' | 'cancelled') {
  must(await db.from('orders').update({ status }).eq('id', o.id).in('status', ['created', 'failed', 'cancelled']))
}

/**
 * Reads the order from PayPal, checks it is ours, captures it if the buyer approved it, and records the result.
 * Returns the order status, or 'declined' / 'not_approved'.
 */
export async function settle(o: Order, capture: boolean): Promise<string> {
  if (!o.paypal_order_id) return o.status
  const path = `/v2/checkout/orders/${encodeURIComponent(o.paypal_order_id)}`
  let r = await paypal('GET', path)
  if (!r.ok) throw new Error(`paypal order ${r.status}`)
  const unit = r.data.purchase_units?.[0]
  if (r.data.purchase_units?.length !== 1 || unit.custom_id !== o.id || !same(unit.amount, o)) throw new Error('paypal order does not match our order')

  if (r.data.status === 'APPROVED' && capture) {
    const c = await paypal('POST', `${path}/capture`, '{}')
    if (c.ok) r = c
    else {
      const issue = c.data.details?.[0]?.issue
      if (issue === 'INSTRUMENT_DECLINED') { await markUnpaid(o, 'failed'); return 'declined' }
      if (issue !== 'ORDER_ALREADY_CAPTURED') throw new Error(`paypal capture ${c.status} ${issue ?? ''}`)
      r = await paypal('GET', path)
    }
  }
  const captured = r.data.purchase_units?.[0]?.payments?.captures?.at(-1)
  return captured ? recordCapture(o, r.data.id, captured, r.data.payer?.email_address) : 'not_approved'
}
