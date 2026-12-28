/**
 * Emails the owner when an order is ready for them. Called by the database trigger `order_alert` with an order id only.
 * Anyone may call it, so it trusts nothing: it writes only to accounts marked `alerts` in `reviewers`, only for a real paid
 * order that is waiting, and Resend's idempotency key makes a repeated call send nothing. No customer detail is in the email.
 */
import { db, env, findOrder, json, must, readJson, Refusal, serve } from '../_shared/core.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

serve(async (req) => {
  const order = await findOrder((await readJson(req)).order_id)
  if (!order || order.status !== 'paid' || order.mode !== 'live') return json({ sent: 0 })
  const r = must(await db.from('reading_requests').select('status').eq('order_id', order.id).maybeSingle())
  if (r?.status !== 'pending') return json({ sent: 0 })
  const owners = must(await db.from('reviewers').select('user_id').eq('alerts', true)) ?? []
  const to = (await Promise.all(owners.map((o) => db.auth.admin.getUserById(o.user_id)))).map((u) => u.data.user?.email).filter((x): x is string => !!x)
  if (!to.length) return json({ sent: 0 })
  const key = env('RESEND_API_KEY'), link = 'https://www.shefaes.com/#admin-readings'
  if (!key) throw new Refusal('email_off', 503)
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `alert/${order.id}` },
    body: JSON.stringify({ from: 'SHE FAE <no-reply@shefaes.com>', to, subject: `طلب جديد: ${order.product_name}`,
      html: `<div dir="rtl" lang="ar" style="padding:32px 16px;background-color:#DDD6E8;font-family:'Segoe UI',Tahoma,Arial,sans-serif"><div style="max-width:520px;margin:0 auto;background-color:#F8F5EF;border-radius:24px;padding:32px 28px;color:#5E524C;text-align:right"><h1 style="margin:0 0 12px;font-size:23px;line-height:1.5;font-weight:500">طلب جديد: ${esc(order.product_name)}</h1><p style="margin:0 0 22px;font-size:16px;line-height:1.9">أرسلت الزبونة تفاصيلها، وتنتظر قراءتها خلال 48 ساعة.</p><a href="${link}" style="display:inline-block;background-color:#5E524C;color:#F8F5EF;text-decoration:none;font-size:16px;line-height:1.5;padding:13px 30px;border-radius:999px">فتح القراءات</a></div></div>`,
      text: `طلب جديد: ${order.product_name}\nأرسلت الزبونة تفاصيلها، وتنتظر قراءتها خلال 48 ساعة.\n${link}` }),
  })
  if (!res.ok) { console.error('resend', res.status); throw new Refusal('email_failed', 502) }
  return json({ sent: to.length })
})
