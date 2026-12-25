import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

const single = !!process.env.SINGLE_FILE

export default defineConfig({
  base: './',
  // Only these exact public names reach the browser. Never widen this to "PATREON_":
  // that would expose PATREON_CLIENT_SECRET and PATREON_WEBHOOK_SECRET.
  envPrefix: ['VITE_', 'PATREON_CREATOR_URL', 'PATREON_MEMBERSHIP_URL'],
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  build: { assetsInlineLimit: single ? 1e8 : 4096 },
  server: { proxy: { '/api': 'http://localhost:8787' } },
})
