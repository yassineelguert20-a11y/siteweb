/** Small dependency-free server: serves dist/ and the /api routes. Run: npm run build && npm start */
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { computeChart } from './astrology.mjs'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2' }

async function readBody(req, limit = 64_000) {
  const chunks = []; let size = 0
  for await (const c of req) { if ((size += c.length) > limit) throw Object.assign(new Error('too large'), { status: 413 }); chunks.push(c) }
  return Buffer.concat(chunks)
}

export function createApp(env = process.env, fetchFn = fetch) {
  return createServer(async (req, res) => {
    const send = (status, body, headers = {}) => { res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers }); res.end(body === undefined ? '' : JSON.stringify(body)) }
    try {
      const url = new URL(req.url, 'http://x'), route = `${req.method} ${url.pathname}`

      if (route === 'POST /api/chart') {
        let input; try { input = JSON.parse(await readBody(req)) } catch (e) { return send(e.status ?? 400, { error: 'invalid_input' }) }
        const r = await computeChart(input, env, fetchFn)
        return send(r.status, r.body)
      }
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
