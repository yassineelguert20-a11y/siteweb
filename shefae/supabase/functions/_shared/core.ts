/** Shared by every store function: HTTP, database, who is asking, orders. Secrets are read from Supabase Edge Function secrets only. */
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

export const env = (k: string) => (Deno.env.get(k) ?? '').trim()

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
  paypal_order_id: string | null; provider: string; mode: string; status: string; access_hash: string; created_at: string; paid_at: string | null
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
/** Moves an unpaid order to a new status. Paid, pending and refunded orders are left alone. */
export async function markUnpaid(o: Order, status: 'failed' | 'cancelled') {
  must(await db.from('orders').update({ status }).eq('id', o.id).in('status', ['created', 'failed', 'cancelled']))
}
