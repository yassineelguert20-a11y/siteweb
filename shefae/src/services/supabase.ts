import { createClient } from '@supabase/supabase-js'
import { supabaseEnv } from '../config'

/** Email links return with their result in the address hash. Read it before the client clears it. */
const link = new URLSearchParams(location.hash.slice(1))
/** Our own reset email (supabase/templates/recovery.html) brings a key that is only used up when the new password is saved, so the link may be opened twice. */
export const resetKey = link.get('type') === 'recovery' ? link.get('token_hash') ?? '' : ''
/** The page she pressed the Google button on, kept while she is away at Google. */
const BACK = 'shefae.google'
export const google = {
  leave() { try { sessionStorage.setItem(BACK, location.hash.slice(1) || 'account') } catch { /* she returns to her account page */ } },
  back: (() => { try { const b = sessionStorage.getItem(BACK); sessionStorage.removeItem(BACK); return (link.has('access_token') || link.has('error')) && !link.get('type') ? b : null } catch { return null } })(),
  failed: false,
}
google.failed = !!google.back && link.has('error')
export const emailLink = !google.back && (link.has('access_token') || link.has('error') || resetKey)
  ? { type: link.get('type') ?? '', error: link.get('error_code') ?? link.get('error') ?? '' }
  : null

/** null until both environment variables are set. */
export const supabase = supabaseEnv.url && supabaseEnv.key
  ? createClient(supabaseEnv.url, supabaseEnv.key, { auth: { flowType: 'implicit' } })
  : null

export const returnUrl = () => location.origin + location.pathname
