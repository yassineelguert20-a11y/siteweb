/** Public configuration. Values come from .env, see .env.example. */
const env = import.meta.env

const httpsUrl = (value: unknown) => {
  const v = String(value ?? '').trim()
  return /^https:\/\/([\w-]+\.)*patreon\.com(\/|$)/.test(v) ? v : ''
}

/** SHE FAE's own pages. .env values, when set, take priority. */
const creator = 'https://www.patreon.com/Shefae'
const membership = 'https://www.patreon.com/cw/Shefae/membership'

/** From VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY. Both empty = accounts and messages are off. */
export const supabaseEnv = {
  url: String(env.VITE_SUPABASE_URL ?? '').trim().replace(/\/+$/, ''),
  key: String(env.VITE_SUPABASE_ANON_KEY ?? '').trim(),
}

export const config = {
  /** Creator page: used by "إدارة اشتراكي". */
  patreonCreatorUrl: httpsUrl(env.PATREON_CREATOR_URL) || creator,
  /** Membership / checkout page: used by "اشتركي عبر Patreon". */
  patreonMembershipUrl: httpsUrl(env.PATREON_MEMBERSHIP_URL) || membership,
  /** Base path of the server in /server. Empty while it is not deployed. */
  apiBase: String(env.VITE_API_BASE ?? '').replace(/\/$/, ''),
}

/** Prices in US dollars, copied from Patreon on 25 December 2026. Update here when they change there. */
export const prices = {
  membership: 18,
  asOf: new Date(2026, 11, 25),
}

/** One-time services sold as Patreon posts. Texts are in src/i18n/ar/services.ts. */
export const services = [
  { id: 'chart', price: 40, inMembership: true, url: 'https://www.patreon.com/posts/167396028' },
  { id: 'partner', price: 78, inMembership: false, url: 'https://www.patreon.com/posts/168340131' },
  { id: 'palm', price: 40, inMembership: true, url: 'https://www.patreon.com/posts/165586254' },
  { id: 'energy', price: 30, inMembership: true, url: 'https://www.patreon.com/posts/165679845' },
  { id: 'dreams', price: 25, inMembership: true, url: 'https://www.patreon.com/posts/165679631' },
] as const
