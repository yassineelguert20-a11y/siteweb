/** Small dependency-free server: serves dist/ and the /api routes. Run: npm run build && npm start */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computeChart } from './astrology.mjs'
import { authorizeUrl, checkMembership, newState, patreonReady, sameState, seal, unseal, validWebhook } from './patreon.mjs'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }
const HOUR = 3600

async function readBody(req, limit = 64_000) {
  const chunks = []; let size = 0
  for await (const c of req) { if ((size += c.length) > limit) throw Object.assign(new Error('too large'), { status: 413 }); chunks.push(c) }
  return Buffer.concat(chunks)
}

export function createApp(env = process.env, fetchFn = fetch) {
  const secure = env.PUBLIC_ORIGIN?.startsWith('https:') ? '; Secure' : ''
  const cookie = (name, value, age) => `${name}=${value}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${age}${secure}`
  const cookies = (req) => Object.fromEntries((req.headers.cookie ?? '').split('; ').map((c) => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)] }))

  return createServer(async (req, res) => {
    const send = (status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(body === undefined ? '' : JSON.stringify(body)) }
    const go = (location, setCookie) => { res.writeHead(302, { Location: location, 'Set-Cookie': setCookie, 'Cache-Control': 'no-store' }); res.end() }
    try {
      const url = new URL(req.url, 'http://x'), route = `${req.method} ${url.pathname}`

      if (route === 'POST /api/chart') {
        let input; try { input = JSON.parse(await readBody(req)) } catch (e) { return send(e.status ?? 400, { error: 'invalid_input' }) }
        const r = await computeChart(input, env, fetchFn)
        return send(r.status, r.body)
      }
      if (route === 'GET /api/membership') {
        if (!patreonReady(env)) return send(200, { state: 'unverified' })
        const s = unseal(cookies(req).fae_session, env.SESSION_SECRET)
        return send(200, { state: s?.kind === 'session' ? (s.member ? 'member' : 'not_member') : 'unverified' })
      }
      if (route === 'GET /api/patreon/login') {
        if (!patreonReady(env)) return send(501, { error: 'not_configured' })
        const state = newState()
        return go(authorizeUrl(env, state), cookie('fae_state', state, 600))
      }
      if (route === 'GET /api/patreon/callback') {
        if (!patreonReady(env)) return send(501, { error: 'not_configured' })
        const clear = cookie('fae_state', '', 0)
        if (!sameState(url.searchParams.get('state'), cookies(req).fae_state)) return send(400, { error: 'bad_state' })
        const code = url.searchParams.get('code')
        if (!code) return go('/#membership', clear)
        const member = await checkMembership(code, env, fetchFn)
        const session = seal({ kind: 'session', member, exp: Date.now() + HOUR * 1000 }, env.SESSION_SECRET)
        return go('/#membership', [clear, cookie('fae_session', session, HOUR)])
      }
      if (route === 'POST /api/patreon/webhook') {
        const raw = await readBody(req, 1_000_000)
        if (!validWebhook(raw, req.headers['x-patreon-signature'], env.PATREON_WEBHOOK_SECRET)) return send(401, { error: 'bad_signature' })
        // Membership is re-read from Patreon at each sign-in, so nothing is stored.
        // Trigger side effects here (for example a welcome email) from x-patreon-event.
        return send(200, { ok: true })
      }
      // Future premium content: add routes here that require unseal(...).member === true before answering.
      if (url.pathname.startsWith('/api/')) return send(404, { error: 'not_found' })

      if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, { error: 'method' })
      const file = normalize(join(dist, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)))
      if (!file.startsWith(dist + sep)) return send(404, { error: 'not_found' })
      const data = await readFile(file).catch(() => null)
      if (!data) return send(404, { error: 'not_found' })
      res.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' })
      res.end(data)
    } catch (e) {
      console.error(req.method, req.url?.split('?')[0], e.message)
      if (!res.headersSent) send(e.status ?? 502, { error: 'failed' })
    }
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = process.env.PORT || 8787
  createApp().listen(port, () => console.log(`SHE FAE on http://localhost:${port}`))
}
