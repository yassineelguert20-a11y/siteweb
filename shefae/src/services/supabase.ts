import { createClient } from '@supabase/supabase-js'
import { supabaseEnv } from '../config'

/** Email links return with their result in the address hash. Read it before the client clears it. */
const link = new URLSearchParams(location.hash.slice(1))
/** Our own reset email (supabase/templates/recovery.html) brings a key that is only used up when the new password is saved, so the link may be opened twice. */
export const resetKey = link.get('type') === 'recovery' ? link.get('token_hash') ?? '' : ''
export const emailLink = link.has('access_token') || link.has('error') || resetKey
  ? { type: link.get('type') ?? '', error: link.get('error_code') ?? link.get('error') ?? '' }
  : null

/** null until both environment variables are set. */
export const supabase = supabaseEnv.url && supabaseEnv.key
  ? createClient(supabaseEnv.url, supabaseEnv.key, { auth: { flowType: 'implicit' } })
  : null

export const returnUrl = () => location.origin + location.pathname
