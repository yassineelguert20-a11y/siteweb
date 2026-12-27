/**
 * The owner's side of the readings: see the details and the draft, change it, approve it.
 * Only accounts listed in the private table `reviewers` get past the first line.
 * POST { action: review_count | review_list | review_save | review_send | review_rewrite, order_id?, text? }
 */
import { currentUser, db, json, must, Refusal } from './core.ts'
import { write } from './auto.ts'

const OPEN = ['pending', 'in_progress']
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

export async function isReviewer(req: Request): Promise<boolean> {
  const user = await currentUser(req)
  return !!user && !!must(await db.from('reviewers').select('user_id').eq('user_id', user.id).maybeSingle())
}

/** Paid readings waiting for an answer, oldest first. Refunded orders are left out. */
async function waiting() {
  const rows = must(await db.from('reading_requests')
    .select('order_id, product_id, status, customer_name, birth_date, birth_time, birth_place, details, submitted_at, automatic, orders!inner(product_name, customer_email, mode, status)')
    .in('status', OPEN).eq('orders.status', 'paid').order('submitted_at').limit(100)) ?? []
  const drafts = rows.length ? must(await db.from('reading_drafts').select('order_id, body').in('order_id', rows.map((r) => r.order_id))) ?? [] : []
  const by = new Map(drafts.map((d) => [d.order_id, d.body as string]))
  return rows.map(({ orders, ...r }) => ({ ...r, ...(orders as unknown as { product_name: string; customer_email: string; mode: string }), draft: by.get(r.order_id) ?? null }))
}

export async function review(req: Request, body: Record<string, unknown>, later: (work: Promise<unknown>) => void): Promise<Response> {
  if (!(await isReviewer(req))) {
    if (body.action === 'review_count') return json({ reviewer: false, count: 0 })
    throw new Refusal('not_found', 404)
  }
  if (body.action === 'review_count') return json({ reviewer: true, count: (await waiting()).length })
  if (body.action === 'review_list') {
    const list = await waiting()
    for (const r of list) if (r.automatic && !r.draft) later(write(r.order_id)) // picks up interrupted writing
    return json({ list })
  }
  const id = String(body.order_id), text = typeof body.text === 'string' ? body.text.trim().slice(0, 40_000) : ''
  if (!uuid.test(id)) throw new Refusal('not_found', 404)
  if (!(await waiting()).some((r) => r.order_id === id)) throw new Refusal('already_sent', 409)
  switch (body.action) {
    case 'review_save':
      if (!text) throw new Refusal('incomplete')
      must(await db.from('reading_drafts').upsert({ order_id: id, body: text, updated_at: new Date().toISOString() }))
      return json({ ok: true })
    case 'review_send': {
      // Exactly the text on the owner's screen is sent, nothing else.
      if (text.length < 40) throw new Refusal('incomplete')
      const sent = must(await db.from('reading_requests').update({ reply: text, status: 'completed' }).eq('order_id', id).in('status', OPEN).select('order_id'))
      if (!sent?.length) throw new Refusal('already_sent', 409)
      must(await db.from('reading_drafts').delete().eq('order_id', id))
      return json({ ok: true })
    }
    case 'review_rewrite': {
      const r = must(await db.from('reading_requests').select('automatic').eq('order_id', id).single())
      if (!r?.automatic) throw new Refusal('invalid')
      must(await db.from('reading_requests').update({ status: 'pending', auto_tries: 0, auto_at: null }).eq('order_id', id).in('status', OPEN))
      must(await db.from('reading_drafts').delete().eq('order_id', id))
      later(write(id))
      return json({ ok: true })
    }
  }
  throw new Refusal('invalid')
}
