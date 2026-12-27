/**
 * Sends an approved reading to the customer's email. Only the owner (table `reviewers`) can call it, and only for a
 * paid order whose reading has already been approved: the text comes from the database, never from the request.
 * POST { action: 'ready' } | { order_id, again? }     Secret: RESEND_API_KEY (sending access is enough).
 */
import { currentUser, db, env, findOrder, json, must, readJson, Refusal, serve } from '../_shared/core.ts'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const body = (text: string) => text.split(/\n+/).map((l) => l.trim()).filter(Boolean).map((l) => l.startsWith('## ')
  ? `<h2 style="margin:26px 0 8px;font-size:19px;line-height:1.6;font-weight:600">${esc(l.slice(3))}</h2>`
  : `<p style="margin:0 0 14px;font-size:16px;line-height:1.9">${esc(l)}</p>`).join('')

const page = (name: string, text: string, ai: boolean) => `<div dir="rtl" lang="ar" style="margin:0;padding:32px 16px;background-color:#DDD6E8;font-family:'Segoe UI',Tahoma,Arial,sans-serif">
  <table role="presentation" align="center" cellpadding="0" cellspacing="0" style="width:100%;max-width:560px;margin:0 auto">
    <tr><td align="center" style="padding:8px 0 28px"><img src="https://www.shefaes.com/email-logo.png" width="180" height="52" alt="SHE FAE" style="display:block;border:0"></td></tr>
    <tr><td align="right" style="background-color:#F8F5EF;border-radius:24px;padding:36px 28px;color:#5E524C;text-align:right">
      <h1 style="margin:0 0 14px;font-size:24px;line-height:1.5;font-weight:500">قراءتك جاهزة: ${esc(name)}</h1>
      ${body(text)}
      ${ai ? '<p style="margin:22px 0 0;font-size:14px;line-height:1.9">كُتبت هذه القراءة بمساعدة الذكاء الاصطناعي من تفاصيلك، وراجعها المنجم قبل إرسالها. هي للتأمل، ولا تحكم على مستقبلك.</p>' : ''}
      <p style="margin:26px 0 0"><a href="https://www.shefaes.com/#account" style="display:inline-block;background-color:#5E524C;color:#F8F5EF;text-decoration:none;font-size:16px;line-height:1.5;padding:13px 30px;border-radius:999px">افتحي حسابك</a></p>
      <p style="margin:18px 0 0;font-size:14px;line-height:1.9">تبقى القراءة محفوظة في حسابك على الموقع.</p>
    </td></tr>
  </table>
</div>`

serve(async (req) => {
  const input = await readJson(req), key = env('RESEND_API_KEY')
  if (input.action === 'ready') return json({ ready: !!key })
  const user = await currentUser(req)
  if (!user || !must(await db.from('reviewers').select('user_id').eq('user_id', user.id).maybeSingle())) throw new Refusal('not_found', 404)
  const order = await findOrder(input.order_id)
  if (!order || order.status !== 'paid') throw new Refusal('not_found', 404)
  const r = must(await db.from('reading_requests').select('status, reply, automatic').eq('order_id', order.id).maybeSingle())
  if (r?.status !== 'completed' || !r.reply) throw new Refusal('incomplete')
  if (order.mode !== 'live') return json({ sent: false, test: true }) // test orders carry made-up addresses
  if (!key) throw new Refusal('email_off', 503)
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': input.again === true ? `reading/${order.id}/${Math.floor(Date.now() / 6e4)}` : `reading/${order.id}` },
    body: JSON.stringify({ from: 'SHE FAE <no-reply@shefaes.com>', to: [order.customer_email], subject: `قراءتك جاهزة: ${order.product_name} | SHE FAE`,
      html: page(order.product_name, r.reply, !!r.automatic), text: `${r.reply}\n\nhttps://www.shefaes.com/#account` }),
  })
  if (!res.ok) { console.error('resend', res.status); throw new Refusal('email_failed', 502) }
  return json({ sent: true })
})
