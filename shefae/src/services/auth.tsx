import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { emailLink, returnUrl, supabase } from './supabase'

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

export const signIn = async (email: string, password: string): Outcome =>
  code((await supabase!.auth.signInWithPassword({ email, password })).error)

export async function signUp(email: string, password: string, name: string): Promise<{ error: string; confirm: boolean }> {
  const { data, error } = await supabase!.auth.signUp({ email, password, options: { emailRedirectTo: returnUrl() } })
  if (!error && data.session && name) await supabase!.from('profiles').upsert({ id: data.session.user.id, display_name: name })
  return { error: code(error), confirm: !data.session }
}
export const sendReset = async (email: string): Outcome =>
  code((await supabase!.auth.resetPasswordForEmail(email, { redirectTo: returnUrl() })).error)
export const setPassword = async (password: string): Outcome => code((await supabase!.auth.updateUser({ password })).error)
export async function signOut() {
  await supabase!.auth.signOut({ scope: 'local' })
  // Order links kept in this browser stay: guests need them, and they open nothing without their secret.
  try { sessionStorage.clear() } catch { /* storage blocked */ }
  // Reload so that nothing personal stays in memory on a shared device.
  location.hash = 'home'
  location.reload()
}
