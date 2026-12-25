/**
 * POST { order_id, secret } after the buyer approves in PayPal.
 * Nothing the browser says about the payment is used: the order is read from PayPal, checked, captured and recorded.
 */
import { authorizedOrder, json, readJson, Refusal, serve, settle } from '../_shared/store.ts'

serve(async (req) => {
  const { order } = await authorizedOrder(req, await readJson(req))
  if (order.status === 'paid' || order.status === 'refunded') return json({ status: order.status })
  const status = await settle(order, true)
  if (status === 'declined') throw new Refusal('declined', 402)
  if (status === 'not_approved') throw new Refusal('not_approved', 409)
  return json({ status })
})
