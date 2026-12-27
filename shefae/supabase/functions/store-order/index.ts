/**
 * Everything a customer does with an order she owns, by account or by her secret order link.
 * POST { action, order_id, secret?, ... }: view | details | photo | download | cancel | claim
 */
import { authorizedOrder, db, json, markUnpaid, must, type Order, paypalReady, readJson, Refusal, serve, settle } from '../_shared/store.ts'
import { isAutomatic, write } from '../_shared/auto.ts'
import { review } from '../_shared/review.ts'
import { isTest, QUESTIONS, validZone, writeResult } from '../_shared/results.ts'

const BUCKET = 'store'
const LINK_SECONDS = 300
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

/** What each reading needs. The form is src/components/ReadingForm.tsx. */
const needs: Record<string, { birth?: boolean; photo?: boolean; required: string[]; optional: string[] }> = {
  chart: { birth: true, required: [], optional: ['questions'] },
  partner: { required: ['mother_name', 'partner_name', 'partner_mother_name', 'situation'], optional: [] },
  palm: { photo: true, required: [], optional: ['questions'] },
  energy: { required: ['feeling'], optional: [] },
  dreams: { required: ['dream'], optional: ['feeling'] },
}

const isDate = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d) && d >= '1900-01-01' && Date.parse(d) <= Date.now() + 864e5
const isTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t)

async function unlocked(order: Order) {
  if (order.status !== 'paid') return false
  const access = must(await db.from('product_access').select('revoked_at').eq('order_id', order.id).maybeSingle())
  return !!access && !access.revoked_at
}
const files = async (order: Order) =>
  must(await db.from('product_files').select('id, title, path').eq('product_id', order.product_id).order('sort')) ?? []
const reading = async (order: Order) =>
  must(await db.from('reading_requests').select('*').eq('order_id', order.id).maybeSingle())

/** Keeps working after the answer has been sent. */
const later = (work: Promise<unknown>) => {
  const safe = work.catch((e) => console.error('later:', e.message))
  ;(globalThis as { EdgeRuntime?: { waitUntil(p: Promise<unknown>): void } }).EdgeRuntime?.waitUntil(safe)
}

serve(async (req) => {
  const body = await readJson(req)
  if (typeof body.action === 'string' && body.action.startsWith('review_')) return review(req, body, later)
  const { order, user, bySecret } = await authorizedOrder(req, body)

  switch (body.action) {
    case 'view': {
      // Catches a payment that finished while no page was open and no webhook has arrived yet.
      if ((order.status === 'created' || order.status === 'pending') && order.paypal_order_id && paypalReady()) {
        try { const s = await settle(order, false); if (s !== 'not_approved') order.status = s } catch (e) { console.error('refresh:', (e as Error).message) }
        if (order.status === 'paid') order.paid_at ??= new Date().toISOString()
      }
      const open = await unlocked(order)
      const r = open ? await reading(order) : null
      if (r?.automatic && r.status !== 'completed') later(write(order.id)) // picks up a reading whose writing was interrupted
      return json({
        order: {
          id: order.id, product_id: order.product_id, product_name: order.product_name, amount: order.amount, currency: order.currency,
          status: order.status, provider: order.provider, mode: order.mode, email: order.customer_email, created_at: order.created_at, paid_at: order.paid_at, has_account: !!order.user_id,
        },
        files: open ? (await files(order)).map(({ id, title }) => ({ id, title })) : [],
        reading: r && { status: r.status, automatic: r.status === 'awaiting_details' ? await isAutomatic(order) : r.automatic, submitted_at: r.submitted_at, completed_at: r.completed_at, ...(r.status === 'completed' ? { reply: r.reply, has_file: !!r.reply_file } : {}) },
      })
    }
    case 'details': {
      if (!(await unlocked(order))) throw new Refusal('unpaid', 403)
      const r = await reading(order), need = needs[order.product_id]
      if (!r || !(need || isTest(order.product_id))) throw new Refusal('not_a_reading')
      if (r.status !== 'awaiting_details') throw new Refusal('already_sent', 409)
      const name = text(body.customer_name, 100)
      if (!name) throw new Refusal('incomplete')
      const row: Record<string, unknown> = { customer_name: name }

      // The "Discover yourself" tests: the result is written here, now that the order is paid.
      if (isTest(order.product_id)) {
        const date = text(body.birth_date, 10), time = body.time_unknown === true ? null : text(body.birth_time, 5), zone = text(body.zone, 40) || null, partner = text(body.partner_date, 10)
        const answers = Array.isArray(body.answers) ? body.answers : []
        if (!isDate(date) || (time !== null && !isTime(time)) || (zone && !validZone(zone)) || (order.product_id === 'self_marriage' && !isDate(partner)) ||
          answers.length !== QUESTIONS || !answers.every((a) => Number.isInteger(a) && a >= 0 && a < 4)) throw new Refusal('incomplete')
        const reply = writeResult(order.product_id, name, { date, time, zone, partnerDate: partner || undefined, answers: answers as number[] })
        const done = must(await db.from('reading_requests').update({ ...row, birth_date: date, birth_time: time, time_unknown: !time, birth_place: text(body.birth_place, 120) || null,
          details: { answers, zone, ...(partner ? { partner_date: partner } : {}) }, reply, status: 'completed', submitted_at: new Date().toISOString() })
          .eq('order_id', order.id).eq('status', 'awaiting_details').select('order_id'))
        if (!done?.length) throw new Refusal('already_sent', 409)
        return json({ status: 'completed' })
      }
      if (!need) throw new Refusal('not_a_reading')

      if (need.birth) {
        const date = text(body.birth_date, 10), time = text(body.birth_time, 5), place = text(body.birth_place, 120), unknown = body.time_unknown === true
        if (!isDate(date) || !place || (!unknown && !isTime(time))) throw new Refusal('incomplete')
        Object.assign(row, { birth_date: date, birth_time: unknown ? null : time, time_unknown: unknown, birth_place: place })
      }
      const given = (body.details ?? {}) as Record<string, unknown>, details: Record<string, string> = {}
      for (const k of [...need.required, ...need.optional]) {
        const v = text(given[k], 5000)
        if (v) details[k] = v
        else if (need.required.includes(k)) throw new Refusal('incomplete')
      }
      if (need.photo) {
        // Only files really uploaded for this order count.
        const { data, error } = await db.storage.from(BUCKET).list(`photos/${order.id}`, { limit: 10 })
        if (error) throw new Error(`storage: ${error.message}`)
        const uploaded = new Set(data.map((f) => `photos/${order.id}/${f.name}`))
        const photos = (Array.isArray(body.photos) ? body.photos : []).filter((p) => uploaded.has(p)).slice(0, 4)
        if (!photos.length) throw new Refusal('photo')
        row.photos = photos
      }
      const automatic = await isAutomatic(order)
      const saved = must(await db.from('reading_requests').update({ ...row, details, automatic, status: 'pending', submitted_at: new Date().toISOString() })
        .eq('order_id', order.id).eq('status', 'awaiting_details').select('order_id'))
      if (!saved?.length) throw new Refusal('already_sent', 409)
      if (automatic) later(write(order.id))
      return json({ status: 'pending' })
    }
    case 'photo': {
      if (!(await unlocked(order)) || !needs[order.product_id]?.photo) throw new Refusal('unpaid', 403)
      const ext = ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' } as Record<string, string>)[String(body.type)]
      if (!ext) throw new Refusal('photo_type')
      const { data: list } = await db.storage.from(BUCKET).list(`photos/${order.id}`, { limit: 10 })
      if ((list?.length ?? 0) >= 8) throw new Refusal('too_many', 429)
      const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(`photos/${order.id}/${crypto.randomUUID()}.${ext}`)
      if (error) throw new Error(`storage: ${error.message}`)
      return json({ path: data.path, token: data.token })
    }
    case 'download': {
      if (!(await unlocked(order))) throw new Refusal('unpaid', 403)
      let path: string | undefined
      if (body.file === 'reply') { const r = await reading(order); if (r?.status === 'completed') path = r.reply_file ?? undefined }
      else path = (await files(order)).find((f) => f.id === body.file)?.path
      if (!path) throw new Refusal('not_found', 404)
      const { data, error } = await db.storage.from(BUCKET).createSignedUrl(path, LINK_SECONDS, { download: true })
      if (error) throw new Error(`storage: ${error.message}`)
      return json({ url: data.signedUrl })
    }
    case 'cancel':
      await markUnpaid(order, 'cancelled')
      return json({ ok: true })
    case 'claim': {
      if (!user || !bySecret) throw new Refusal('sign_in', 401)
      if (order.user_id === user.id) return json({ ok: true })
      if (!must(await db.rpc('claim_order', { p_order: order.id, p_user: user.id }))) throw new Refusal('already_claimed', 409)
      return json({ ok: true })
    }
  }
  throw new Refusal('invalid')
})
