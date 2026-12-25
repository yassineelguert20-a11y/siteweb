/**
 * Patreon OAuth and webhook helpers. Patreon stays the only record of subscriptions:
 * nothing is stored here. The result of one check lives in a signed cookie for an hour.
 */
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y) }
const mac = (data, secret) => createHmac('sha256', secret).update(data).digest('base64url')

export const patreonReady = (env) =>
  !!(env.PATREON_CLIENT_ID && env.PATREON_CLIENT_SECRET && env.PATREON_CAMPAIGN_ID && env.SESSION_SECRET?.length >= 32)

export function seal(payload, secret) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${data}.${mac(data, secret)}`
}
export function unseal(token, secret, now = Date.now()) {
  const [data, sig] = String(token ?? '').split('.')
  if (!data || !sig || !secret || !same(sig, mac(data, secret))) return null
  const payload = JSON.parse(Buffer.from(data, 'base64url'))
  return payload.exp > now ? payload : null
}

export const newState = () => randomBytes(24).toString('base64url')
export const sameState = (a, b) => !!a && !!b && same(a, b)
const redirectUri = (env) => `${env.PUBLIC_ORIGIN}/api/patreon/callback`

export const authorizeUrl = (env, state) => 'https://www.patreon.com/oauth2/authorize?' + new URLSearchParams({
  response_type: 'code', client_id: env.PATREON_CLIENT_ID, redirect_uri: redirectUri(env), scope: 'identity identity.memberships', state,
})

/** True only for an active, paying membership of our own campaign. */
export const isActiveMember = (identity, campaignId) => (identity.included ?? []).some((m) =>
  m.type === 'member' && m.relationships?.campaign?.data?.id === String(campaignId) &&
  m.attributes?.patron_status === 'active_patron' && m.attributes?.currently_entitled_amount_cents > 0)

export async function checkMembership(code, env, fetchFn = fetch) {
  const tokenRes = await fetchFn('https://www.patreon.com/api/oauth2/token', {
    method: 'POST', signal: AbortSignal.timeout(15000), headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, grant_type: 'authorization_code', client_id: env.PATREON_CLIENT_ID, client_secret: env.PATREON_CLIENT_SECRET, redirect_uri: redirectUri(env) }),
  })
  if (!tokenRes.ok) throw new Error(`token ${tokenRes.status}`)
  const { access_token } = await tokenRes.json()
  const query = new URLSearchParams({ include: 'memberships,memberships.campaign', 'fields[member]': 'patron_status,currently_entitled_amount_cents' })
  const idRes = await fetchFn(`https://www.patreon.com/api/oauth2/v2/identity?${query}`, { signal: AbortSignal.timeout(15000), headers: { Authorization: `Bearer ${access_token}` } })
  if (!idRes.ok) throw new Error(`identity ${idRes.status}`)
  return isActiveMember(await idRes.json(), env.PATREON_CAMPAIGN_ID)
}

/** Patreon signs webhook bodies with HMAC-MD5 (hex) in X-Patreon-Signature. */
export const validWebhook = (raw, signature, secret) =>
  !!secret && !!signature && same(signature, createHmac('md5', secret).update(raw).digest('hex'))
