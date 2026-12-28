import { supabaseEnv } from '../config'

export const canSend = !!(supabaseEnv.url && supabaseEnv.key)

/** Adds one row to public.messages as an anonymous visitor, who may insert but never read. */
export async function sendMessage(name: string, email: string, message: string) {
  try {
    const res = await fetch(`${supabaseEnv.url}/rest/v1/messages`, {
      method: 'POST',
      headers: { apikey: supabaseEnv.key, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ name, email, message }),
    })
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`)
    return true
  } catch (e) {
    console.error('contact:', e)
    return false
  }
}
