/** Public configuration. Values come from .env, see .env.example. */
const env = import.meta.env

/** From VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Both empty = shop, accounts and messages are off. */
export const supabaseEnv = {
  url: String(env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, ''),
  key: String(env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
}

export const config = {
  /** Base path of the server in /server (birth chart calculation). Empty while it is not deployed. */
  apiBase: String(env.VITE_API_BASE ?? '').replace(/\/$/, ''),
}
