/**
 * One question, one answer, after the result of a "Discover yourself" test.
 * Customer (account or secret order link): { action: 'view' | 'ask', order_id, secret?, text? }
 * Owner (table `reviewers`): { action: 'count' | 'list' | 'send', order_id?, text? }
 * Claude writes the answer from her result and her question, and it is sent without approval: the owner chose this, and the page says so.
 * The owner answers only the questions Claude could not, and can read the rest.
 */
import { authorizedOrder, currentUser, db, env, findOrder, json, must, type Order, readJson, Refusal, serve } from '../_shared/core.ts'
import { autoReady, claude } from '../_shared/claude.ts'
import { manner, single } from '../_shared/voice.ts'

const TRIES = 3
const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const later = (work: Promise<unknown>) => {
  const safe = work.catch((e) => console.error('later:', e.message))
  ;(globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(safe)
}
/** Her finished result, or null when this order may not ask. */
async function result(order: Order) {
  if (order.status !== 'paid' || !order.product_id.startsWith('self_')) return null
  const access = must(await db.from('product_access').select('revoked_at').eq('order_id', order.id).maybeSingle())
  if (!access || access.revoked_at) return null
  const r = must(await db.from('reading_requests').select('status, customer_name, reply').eq('order_id', order.id).maybeSingle())
  return r?.status === 'completed' && r.reply ? r : null
}
const row = async (id: string) => must(await db.from('reading_questions').select('*').eq('order_id', id).maybeSingle())

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const lines = (s: string) => s.split(/\n+/).filter((l) => l.trim()).map((l) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.9">${esc(l.trim())}</p>`).join('')
async function mail(to: string[], key: string, subject: string, title: string, body: string, link: string, label: string) {
  if (!env('RESEND_API_KEY') || !to.length) return false
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${env('RESEND_API_KEY')}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ from: 'SHE FAE <no-reply@shefaes.com>', to, subject, text: `${title}\n${link}`,
      html: `<div dir="rtl" lang="ar" style="padding:32px 16px;background-color:#DDD6E8;font-family:'Segoe UI',Tahoma,Arial,sans-serif"><div style="max-width:560px;margin:0 auto;background-color:#F8F5EF;border-radius:24px;padding:34px 28px;color:#5E524C;text-align:right"><h1 style="margin:0 0 14px;font-size:23px;line-height:1.5;font-weight:500">${esc(title)}</h1>${body}<p style="margin:24px 0 0"><a href="${link}" style="display:inline-block;background-color:#5E524C;color:#F8F5EF;text-decoration:none;font-size:16px;line-height:1.5;padding:13px 30px;border-radius:999px">${label}</a></p></div></div>` }),
  })
  if (!res.ok) console.error('resend', res.status)
  return res.ok
}
/** Only when the answer could not be written: then a person has to. */
async function alertOwner(order: Order) {
  if (order.mode !== 'live') return
  const owners = must(await db.from('reviewers').select('user_id').eq('alerts', true)) ?? []
  const to = (await Promise.all(owners.map((o) => db.auth.admin.getUserById(o.user_id)))).map((u) => u.data.user?.email).filter((x): x is string => !!x)
  await mail(to, `question/${order.id}`, `سؤال يحتاج إلى جواب: ${order.product_name}`, `سؤال يحتاج إلى جواب: ${order.product_name}`, lines('لم يُكتب الجواب تلقائياً، والزبونة تنتظره.'), 'https://www.shefaes.com/#admin-readings', 'فتح السؤال')
}

/** Puts the answer on her page, once, and sends it to her email. */
async function answer(order: Order, text: string) {
  const sent = must(await db.from('reading_questions').update({ answer: text, answered_at: new Date().toISOString(), draft: null }).eq('order_id', order.id).is('answer', null).select('order_id'))
  if (!sent?.length) return null
  return order.mode === 'live' && await mail([order.customer_email], `answer/${order.id}`, `جواب سؤالك | SHE FAE`, 'جواب سؤالك', lines(text), `https://www.shefaes.com/#order-${order.id}`, 'افتحي نتيجتك').catch(() => false)
}

/** Writes the answer and sends it by itself. A failed or interrupted try is repeated while her page is open; after the last one the owner is told. */
async function write(id: string): Promise<void> {
  const q = await row(id), order = await findOrder(id)
  if (!q || !order || q.answer || q.tries >= TRIES || (q.taken_at && Date.parse(q.taken_at) > Date.now() - 18e4)) return
  const mine = must(await db.from('reading_questions').update({ tries: q.tries + 1, taken_at: new Date().toISOString() }).eq('order_id', id).eq('tries', q.tries).is('answer', null).select('order_id'))
  const r = mine?.length ? await result(order) : null
  if (!r) return
  try {
    if (!autoReady()) throw new Error('claude: no key')
    const safe = (s: string) => s.replaceAll('</details>', '')
    const text = q.draft ?? (await claude(manner, `<details>\nالاسم: ${safe(r.customer_name ?? '')}\nالاختبار: ${order.product_name}\nالنتيجة التي قرأتها:\n${safe(r.reply!.split('\n## كيف كُتبت')[0])}\n\nسؤالها: ${safe(q.question)}\n</details>\n\n${single}`, 8000)).replace(/^#+ .*\n+/, '')
    if (text.length < 200) throw new Error('claude: unusable answer')
    await answer(order, text)
  } catch (e) {
    console.error('question:', (e as Error).message)
    if (q.tries + 1 >= TRIES) return alertOwner(order)
    must(await db.from('reading_questions').update({ taken_at: null }).eq('order_id', id).is('answer', null))
    return write(id)
  }
}

async function waiting() {
  return must(await db.from('reading_questions').select('order_id, question, asked_at, draft, tries, orders!inner(product_name, customer_email, mode, status)').is('answer', null).eq('orders.status', 'paid').order('asked_at').limit(100)) ?? []
}

serve(async (req) => {
  const body = await readJson(req)
  if (body.action === 'view' || body.action === 'ask') {
    const { order } = await authorizedOrder(req, body), open = await result(order)
    if (body.action === 'ask') {
      const text = clean(body.text, 600)
      if (!open) throw new Refusal('unpaid', 403)
      if (text.length < 5) throw new Refusal('incomplete')
      const { error } = await db.from('reading_questions').insert({ order_id: order.id, question: text })
      if (error?.code === '23505') throw new Refusal('already_sent', 409)
      if (error) throw new Error(`database: ${error.message}`)
      later(write(order.id))
    }
    const q = open ? await row(order.id) : null
    if (q && !q.answer) later(write(order.id)) // picks up an interrupted answer
    return json({ can: !!open, question: q?.question ?? null, answer: q?.answer ?? null })
  }

  const user = await currentUser(req)
  if (!user || !must(await db.from('reviewers').select('user_id').eq('user_id', user.id).maybeSingle())) throw new Refusal('not_found', 404)
  const list = (await waiting()).filter((q) => q.tries >= TRIES)
  if (body.action === 'count') return json({ count: list.filter((q) => (q.orders as unknown as { mode: string }).mode === 'live').length })
  if (body.action === 'list') {
    const ids = list.map((q) => q.order_id)
    const results = ids.length ? must(await db.from('reading_requests').select('order_id, customer_name, reply').in('order_id', ids)) ?? [] : []
    const by = new Map(results.map((r) => [r.order_id, r]))
    const done = must(await db.from('reading_questions').select('order_id, question, answer, answered_at, orders!inner(product_name, customer_email)').not('answer', 'is', null).order('answered_at', { ascending: false }).limit(30)) ?? []
    return json({ done: done.map(({ orders, ...q }) => ({ ...q, ...(orders as unknown as { product_name: string; customer_email: string }) })), list: list.map(({ orders, tries: _, ...q }) => ({ ...q, ...(orders as unknown as { product_name: string; customer_email: string; mode: string }), customer_name: by.get(q.order_id)?.customer_name ?? '', result: by.get(q.order_id)?.reply ?? '' })) })
  }
  const q = list.find((x) => x.order_id === body.order_id)
  if (!q) throw new Refusal('already_sent', 409)
  if (body.action === 'send') {
    const text = clean(body.text, 10_000)
    if (text.length < 20) throw new Refusal('incomplete')
    const mailed = await answer((await findOrder(q.order_id))!, text)
    if (mailed === null) throw new Refusal('already_sent', 409)
    return json({ ok: true, mailed })
  }
  throw new Refusal('invalid')
})
