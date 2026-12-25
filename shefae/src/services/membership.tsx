/**
 * Membership state. Patreon is the only source of truth: the server checks it and
 * answers GET {apiBase}/membership. Opening a Patreon link never changes this state.
 * Premium content must be served by the server after its own check, never bundled here.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { config } from '../config'

export type MembershipState = 'unverified' | 'checking' | 'member' | 'not_member' | 'unavailable'

const Context = createContext<MembershipState>('unverified')
export const useMembership = () => useContext(Context)

export const canVerify = !!config.apiBase
export const verifyUrl = `${config.apiBase}/patreon/login`

export function MembershipProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MembershipState>(canVerify ? 'checking' : 'unverified')
  useEffect(() => {
    if (!canVerify) return
    fetch(`${config.apiBase}/membership`, { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => setState(d.state === 'member' || d.state === 'not_member' ? d.state : 'unverified'))
      .catch(() => setState('unavailable'))
  }, [])
  return <Context.Provider value={state}>{children}</Context.Provider>
}
