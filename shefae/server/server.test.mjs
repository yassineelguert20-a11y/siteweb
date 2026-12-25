import test from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import { createApp } from './index.mjs'

const env = { PUBLIC_ORIGIN: 'http://localhost', SESSION_SECRET: 's'.repeat(32), PATREON_CLIENT_ID: 'id', PATREON_CLIENT_SECRET: 'sec', PATREON_CAMPAIGN_ID: '77', PATREON_WEBHOOK_SECRET: 'hook', ASTRO_API_URL: 'https://astro.test', ASTRO_API_KEY: 'k' }
const member = (campaign, status = 'active_patron') => ({ included: [{ type: 'member', attributes: { patron_status: status, currently_entitled_amount_cents: 500 }, relationships: { campaign: { data: { id: campaign } } } }] })
const mock = (identity, chart) => async (u) => Response.json(String(u).includes('/token') ? { access_token: 't' } : String(u).includes('identity') ? identity : chart)

async function run(e, f, fn) {
  const app = createApp(e, f); await new Promise((r) => app.listen(0, r))
  try { await fn((p, o) => fetch(`http://localhost:${app.address().port}${p}`, { redirect: 'manual', ...o })) } finally { app.close(); app.closeAllConnections() }
}
const jar = (res) => res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ')
async function signIn(get) {
  const login = await get('/api/patreon/login')
  const state = new URL(login.headers.get('location')).searchParams.get('state')
  const back = await get(`/api/patreon/callback?code=c&state=${state}`, { headers: { cookie: jar(login) } })
  return (await get('/api/membership', { headers: { cookie: jar(back) } })).json()
}

test('active member of our campaign is verified', () => run(env, mock(member('77')), async (get) => assert.deepEqual(await signIn(get), { state: 'member' })))
test('other campaign or lapsed membership is refused', async () => {
  await run(env, mock(member('88')), async (get) => assert.deepEqual(await signIn(get), { state: 'not_member' }))
  await run(env, mock(member('77', 'former_patron')), async (get) => assert.deepEqual(await signIn(get), { state: 'not_member' }))
})
test('no cookie, forged cookie and bad state give no access', () => run(env, mock(member('77')), async (get) => {
  assert.deepEqual(await (await get('/api/membership')).json(), { state: 'unverified' })
  const forged = Buffer.from(JSON.stringify({ kind: 'session', member: true, exp: 9e15 })).toString('base64url') + '.x'
  assert.deepEqual(await (await get('/api/membership', { headers: { cookie: `fae_session=${forged}` } })).json(), { state: 'unverified' })
  assert.equal((await get('/api/patreon/callback?code=c&state=zzz')).status, 400)
}))
test('webhook needs a valid signature', () => run(env, fetch, async (get) => {
  const body = '{"data":{}}', sig = createHmac('md5', 'hook').update(body).digest('hex')
  assert.equal((await get('/api/patreon/webhook', { method: 'POST', body, headers: { 'x-patreon-signature': sig } })).status, 200)
  assert.equal((await get('/api/patreon/webhook', { method: 'POST', body, headers: { 'x-patreon-signature': 'no' } })).status, 401)
}))
test('chart: 501 when unconfigured, 400 on bad input, 502 on odd data, houses dropped without a time', async () => {
  const good = { date: '1996-05-14', time: '07:20', timeUnknown: false, place: 'Cairo' }
  const post = (b) => ({ method: 'POST', body: JSON.stringify(b) })
  const chart = { ascendant: 73, cusps: Array.from({ length: 12 }, (_, i) => i * 30), planets: ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].map((id) => ({ id, longitude: 10, retrograde: false })) }
  await run({}, fetch, async (get) => assert.equal((await get('/api/chart', post(good))).status, 501))
  await run(env, mock({}, chart), async (get) => {
    assert.equal((await get('/api/chart', post({}))).status, 400)
    assert.equal((await (await get('/api/chart', post(good))).json()).ascendant, 73)
    const r = await (await get('/api/chart', post({ ...good, timeUnknown: true }))).json()
    assert.equal(r.ascendant, null); assert.equal(r.cusps, null)
  })
  await run(env, mock({}, { planets: [] }), async (get) => assert.equal((await get('/api/chart', post(good))).status, 502))
})
