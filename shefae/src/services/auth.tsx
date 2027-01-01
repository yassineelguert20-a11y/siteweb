import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabaseEnv } from '../config'
import { question } from './question'
import { yearBirth } from './year'
import { emailLink, google, resetKey, returnUrl, supabase } from './supabase'

export interface Account { id: string; email: string }
interface AuthState { status: 'off' | 'loading' | 'out' | 'in'; account: Account | null; recovering: boolean; endRecovery: () => void }

const Context = createContext<AuthState>({ status: 'off', account: null, recovering: false, endRecovery: () => {} })
export const useAuth = () => useContext(Context)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthState['status']>(supabase ? 'loading' : 'off')
  const [account, setAccount] = useState<Account | null>(null)
  const [recovering, setRecovering] = useState(emailLink?.type === 'recovery' && !emailLink.error)
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'INITIAL_SESSION' && google.token) { setTimeout(() => finishGoogle(() => setStatus('out'))); return } // stays "loading" until Google's answer is checked
      const u = session?.user
      // Keep the same object while the person is the same, so token refreshes reload nothing.
      setAccount((old) => (!u ? null : old?.id === u.id && old.email === u.email ? old : { id: u.id, email: u.email ?? '' }))
      setStatus(u ? 'in' : 'out')
      if (event === 'INITIAL_SESSION' && emailLink) location.hash = 'account'
      if (event === 'INITIAL_SESSION' && google.back) { location.hash = google.back; if (u) announce() }
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return <Context.Provider value={{ status, account, recovering, endRecovery: () => setRecovering(false) }}>{children}</Context.Provider>
}

/** Every action answers '' on success, or an error code the interface translates. */
type Outcome = Promise<string>
const code = (e: { code?: string; name?: string } | null) => (e ? e.code || (e.name === 'AuthRetryableFetchError' ? 'network' : 'unknown') : '')

/** Sent on the window when she has just signed in herself, not when an old session is restored. */
export const SIGNED_IN = 'shefae:signed-in'
const announce = () => dispatchEvent(new Event(SIGNED_IN))

export async function signIn(email: string, password: string): Outcome {
  const c = code((await supabase!.auth.signInWithPassword({ email, password })).error)
  if (!c) announce()
  return c
}

export async function signUp(email: string, password: string, name: string): Promise<{ error: string; confirm: boolean }> {
  const { data, error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: returnUrl() } })
  if (!error && data.session && name) await supabase!.from('profiles').upsert({ id: data.session.user.id, display_name: name })
  if (!error && data.session) announce()
  return { error: code(error), confirm: !data.session }
}
/**
 * True when a new account works at once, without a confirmation email (Supabase: Authentication, Sign In / Providers, Email).
 * Only then may a purchase ask for an account first: waiting for an email would stop buyers from paying.
 */
export const instantSignUp = () => settings().then((s) => s?.mailer_autoconfirm === true && s.disable_signup !== true)

interface Settings { mailer_autoconfirm?: boolean; disable_signup?: boolean; external?: { google?: boolean } }
let asked: Promise<Settings | null> | null = null
const settings = () => (asked ??= fetch(`${supabaseEnv.url}/auth/v1/settings`, { headers: { apikey: supabaseEnv.key } }).then((r) => r.json() as Promise<Settings>).catch(() => { asked = null; return null }))

/** Google refuses to open inside the browsers of Instagram, Facebook, TikTok and similar apps, so the button is not offered there. */
const insideApp = /FBAN|FBAV|Instagram|TikTok|musical_ly|BytedanceWebview|Snapchat|Line\/|; wv\)/i.test(navigator.userAgent)
/** True once Google is switched on in Supabase (Authentication, Sign In / Providers). */
export const googleOn = () => (insideApp ? Promise.resolve(false) : settings().then((s) => s?.external?.google === true))
/** Google shows visitors the address it returns to. Going straight back to our own site shows shefaes.com instead of the Supabase address. Both values are public. */
const DIRECT = { home: 'https://www.shefaes.com/', client: '417930683755-0u2r8v2c22q36s21e1o4rs206pv4oe4k.apps.googleusercontent.com' }
export async function signInWithGoogle(): Outcome {
  google.leave()
  const nonce = location.href.split(/[?#]/)[0] === DIRECT.home ? google.newNonce() : ''
  if (nonce) {
    const hash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(nonce)))].map((b) => b.toString(16).padStart(2, '0')).join('')
    location.assign('https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: DIRECT.client, redirect_uri: DIRECT.home, response_type: 'id_token', scope: 'openid email profile', nonce: hash, prompt: 'select_account' }))
    return ''
  }
  return code((await supabase!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: returnUrl(), queryParams: { prompt: 'select_account' } } })).error)
}
/** Supabase checks Google's signature and the one-time number, then opens the session. */
async function finishGoogle(failed: () => void) {
  const { token, nonce } = google
  google.token = ''
  const { error } = nonce ? await supabase!.auth.signInWithIdToken({ provider: 'google', token, nonce }) : { error: true }
  if (error) { google.failed = true; failed() } else announce()
}
export const sendReset = async (email: string): Outcome =>
  code((await supabase!.auth.resetPasswordForEmail(email, { redirectTo: returnUrl() })).error)
let unusedKey = resetKey
export async function setPassword(password: string): Outcome {
  if (unusedKey) {
    const { error } = await supabase!.auth.verifyOtp({ token_hash: unusedKey, type: 'recovery' })
    if (error) return code(error)
    unusedKey = ''
  }
  return code((await supabase!.auth.updateUser({ password })).error)
}
export async function signOut() {
  await supabase!.auth.signOut({ scope: 'local' })
  // Order links kept in this browser stay: guests need them, and they open nothing without their secret.
  question.clear()
  yearBirth.clear()
  try { sessionStorage.clear() } catch { /* storage blocked */ }
  // Reload so that nothing personal stays in memory on a shared device.
  location.hash = 'home'
  location.reload()
}
