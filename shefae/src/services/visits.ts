import { supabase } from './supabase'

/** Counts this browser once a day, with a random number that changes every day. Nothing about the person is sent. */
export async function countVisit() {
  if (!supabase || navigator.webdriver) return
  const day = new Date().toDateString(), KEY = 'shefae.visit'
  try {
    if (JSON.parse(localStorage.getItem(KEY) ?? 'null')?.day === day) return
    const { error } = await supabase.rpc('count_visit', { p_visitor: crypto.randomUUID() })
    if (!error) localStorage.setItem(KEY, JSON.stringify({ day }))
  } catch { /* the site works the same without it */ }
}
