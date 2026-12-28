/**
 * The most compatible sign for marriage, for each of the 12 signs (0 Aries … 11 Pisces).
 * Traditional pairs: the same element, or the two elements that support each other. The pairs are mutual: if his sign suits hers, hers suits his.
 */
import { supabase } from './supabase'

const best = [4, 3, 6, 1, 0, 9, 2, 11, 10, 5, 8, 7]
export const matchOf = (sign: number) => best[sign]

/** Her choice waits in this browser while she signs in, also when Google takes her to another page. */
const KEY = 'shefae.marriage'
const valid = (n: unknown): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 0 && n < 12
export const waiting = {
  get(): number | null { try { const n = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return valid(n) ? n : null } catch { return null } },
  set(sign: number) { try { localStorage.setItem(KEY, String(sign)) } catch { /* the choice stays on this page only */ } },
  clear() { try { localStorage.removeItem(KEY) } catch { /* nothing was kept */ } },
}

export async function saveMatch(userId: string, sign: number) {
  const { error } = await supabase!.from('marriage_matches').upsert({ user_id: userId, sign, match: matchOf(sign), saved_at: new Date().toISOString() })
  return !error
}
export async function savedSign(userId: string): Promise<number | null> {
  const { data } = await supabase!.from('marriage_matches').select('sign').eq('user_id', userId).maybeSingle()
  return valid(data?.sign) ? data.sign : null
}
