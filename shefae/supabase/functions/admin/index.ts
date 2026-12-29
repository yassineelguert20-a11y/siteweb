/**
 * The owner's page (#admin). Every action first checks that the caller's account is in the private table `reviewers`.
 * POST { action: overview | reading | product_save, ... }
 * Prices are never changed here: they must stay equal to the Shopify price or payment stops.
 */
import { currentUser, db, findOrder, json, must, readJson, Refusal, serve } from '../_shared/core.ts'

const PEOPLE = 1000
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

interface Paid { amount: number | string; payments?: { amount: number | string; status: string }[] | null }
/** What the customer really paid. orders.amount is the normal price; a discount code on Shopify's page only shows in payments. */
const received = (o: Paid) => {
  const done = (o.payments ?? []).filter((p) => p.status === 'COMPLETED' || p.status === 'PARTIALLY_REFUNDED')
  return done.length ? done.reduce((s, p) => s + Number(p.amount), 0) : Number(o.amount)
}

async function overview() {
  const [users, profiles, orders, readings, messages, products, paid, visits] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: PEOPLE }),
    db.from('profiles').select('id, display_name'),
    db.from('orders').select('id, user_id, customer_email, product_name, amount, currency, mode, status, created_at, paid_at, payments(amount, status)').order('created_at', { ascending: false }).limit(300),
    db.from('reading_requests').select('order_id, status, submitted_at, completed_at'),
    db.from('messages').select('id, name, email, message, created_at').order('created_at', { ascending: false }).limit(100),
    db.from('products').select('id, name, description, price, currency, active').order('sort'),
    db.from('orders').select('user_id, amount, paid_at, created_at, payments(amount, status)').eq('mode', 'live').eq('status', 'paid'),
    db.rpc('visit_days'),
  ])
  if (users.error) throw new Error('users')
  const names = new Map((must(profiles) ?? []).map((p) => [p.id, p.display_name]))
  const stage = new Map((must(readings) ?? []).map((r) => [r.order_id, r]))
  // Orders made free by a discount code are not sales.
  const live = (must(paid) ?? []).map((o) => ({ ...o, amount: received(o) })).filter((o) => o.amount > 0)
  return json({
    people: users.data.users.map((u) => {
      const mine = live.filter((o) => o.user_id === u.id)
      return { id: u.id, email: u.email ?? '', name: names.get(u.id) || text(u.user_metadata?.name) || null, created_at: u.created_at, last_seen: u.last_sign_in_at ?? null, orders: mine.length, spent: mine.reduce((s, o) => s + o.amount, 0) }
    }).sort((a, b) => b.created_at.localeCompare(a.created_at)),
    orders: (must(orders) ?? []).map(({ user_id: _, payments, ...o }) => ({ ...o, amount: o.status === 'paid' ? received({ amount: o.amount, payments }) : Number(o.amount), reading: stage.get(o.id) ?? null })),
    messages: must(messages) ?? [],
    products: (must(products) ?? []).map((p) => ({ ...p, price: Number(p.price) })),
    sales: live.map((o) => ({ amount: o.amount, at: o.paid_at ?? o.created_at })),
    visits: must(visits) ?? [],
  })
}

serve(async (req) => {
  const body = await readJson(req), user = await currentUser(req)
  if (!user || !must(await db.from('reviewers').select('user_id').eq('user_id', user.id).maybeSingle())) throw new Refusal('not_found', 404)
  switch (body.action) {
    case 'overview': return await overview()
    case 'reading': {
      const order = await findOrder(body.order_id)
      if (!order) throw new Refusal('not_found', 404)
      const r = must(await db.from('reading_requests').select('status, reply').eq('order_id', order.id).maybeSingle())
      return json({ reply: r?.status === 'completed' ? r.reply : null })
    }
    case 'product_save': {
      const name = text(body.name), description = text(body.description)
      if (name.length < 2 || name.length > 80 || description.length < 5 || description.length > 500 || typeof body.active !== 'boolean') throw new Refusal('invalid')
      const saved = must(await db.from('products').update({ name, description, active: body.active }).eq('id', String(body.id)).select('id'))
      if (!saved?.length) throw new Refusal('not_found', 404)
      return json({ ok: true })
    }
  }
  throw new Refusal('invalid')
})
