import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const single = !!process.env.SINGLE_FILE

/** Everything named VITE_* ends up in the browser, so refuse to build with a secret Supabase key. */
function refuseSecretKey(key = '') {
  let role = ''
  try { role = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString()).role } catch { /* not a JWT */ }
  if (key.startsWith('sb_secret_') || role === 'service_role') {
    throw new Error('VITE_SUPABASE_ANON_KEY holds a SECRET key. Use the publishable key (sb_publishable_...) instead.')
  }
}

export default defineConfig(({ mode }) => {
  refuseSecretKey(loadEnv(mode, process.cwd(), 'VITE_').VITE_SUPABASE_ANON_KEY)
  return {
    base: './',
    // Only these exact public names reach the browser. Never widen this to "PATREON_":
    // that would expose PATREON_CLIENT_SECRET and PATREON_WEBHOOK_SECRET.
    envPrefix: ['VITE_', 'PATREON_CREATOR_URL', 'PATREON_MEMBERSHIP_URL'],
    plugins: [react(), ...(single ? [viteSingleFile()] : [])],
    build: { assetsInlineLimit: single ? 1e8 : 4096, chunkSizeWarningLimit: 900 },
    server: { proxy: { '/api': 'http://localhost:8787' } },
  }
})
