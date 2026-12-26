/** PayPal, on top of the shared parts in core.ts. */
import { db, env, markUnpaid, must, type Order, Refusal } from './core.ts'
export * from './core.ts'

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
