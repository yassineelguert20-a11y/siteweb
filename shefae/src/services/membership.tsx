/**
 * Membership state. Patreon is the only source of truth. A trusted server asks Patreon and writes the
 * answer to the memberships table; the browser can only read its own row (see supabase/migrations).
 * Opening a Patreon link never changes this state. Hiding things here is only presentation: premium
 * content must stay in tables or functions that check memberships themselves, never in this bundle.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { supabase } from './supabase'

export type MembershipState = 'unverified' | 'checking' | 'member' | 'not_member' | 'unavailable'

const Context = createContext<MembershipState>('unverified')
export const useMembership = () => useContext(Context)

export function MembershipProvider({ children }: { children: ReactNode }) {
  const { account } = useAuth()
  const [state, setState] = useState<MembershipState>('unverified')
  useEffect(() => {
    if (!account) return setState('unverified')
    let live = true
    setState('checking')
    supabase!.from('memberships').select('active, expires_at').eq('user_id', account.id).maybeSingle().then(({ data, error }) => {
      if (!live) return
      if (error) setState('unavailable')
      else if (!data || Date.parse(data.expires_at) <= Date.now()) setState('unverified')
      else setState(data.active ? 'member' : 'not_member')
    })
    return () => { live = false }
  }, [account])
  return <Context.Provider value={state}>{children}</Context.Provider>
}
