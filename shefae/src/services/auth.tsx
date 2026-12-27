import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabaseEnv } from '../config'
import { emailLink, resetKey, returnUrl, supabase } from './supabase'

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
      const u = session?.user
      // Keep the same object while the person is the same, so token refreshes reload nothing.
      setAccount((old) => (!u ? null : old?.id === u.id && old.email === u.email ? old : { id: u.id, email: u.email ?? '' }))
      setStatus(u ? 'in' : 'out')
      if (event === 'INITIAL_SESSION' && emailLink) location.hash = 'account'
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
let instant: Promise<boolean> | null = null
export const instantSignUp = () => (instant ??= fetch(`${supabaseEnv.url}/auth/v1/settings`, { headers: { apikey: supabaseEnv.key } })
  .then((r) => r.json()).then((s) => s.mailer_autoconfirm === true && s.disable_signup !== true).catch(() => { instant = null; return false }))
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
  try { sessionStorage.clear() } catch { /* storage blocked */ }
  // Reload so that nothing personal stays in memory on a shared device.
  location.hash = 'home'
  location.reload()
}
