import test from 'node:test'
import assert from 'node:assert/strict'
import { createApp } from './index.mjs'

const env = { ASTRO_API_URL: 'https://astro.test', ASTRO_API_KEY: 'k' }
const mock = (_, chart) => async () => Response.json(chart)
async function run(e, f, fn) {
  const app = createApp(e, f); await new Promise((r) => app.listen(0, r))
  try { await fn((p, o) => fetch(`http://localhost:${app.address().port}${p}`, o)) } finally { app.close(); app.closeAllConnections() }
}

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
