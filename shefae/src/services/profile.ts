import { supabase } from './supabase'
import type { BirthInput } from './astrology'

/** null = could not be read. An account without a profile yet gives empty fields. */
export async function loadProfile(id: string): Promise<BirthInput | null> {
  const { data, error } = await supabase!.from('profiles').select('display_name, birth_date, birth_time, time_unknown, birth_place').eq('id', id).maybeSingle()
  if (error) return null
  return {
    name: data?.display_name ?? '', date: data?.birth_date ?? '', time: data?.birth_time?.slice(0, 5) ?? '',
    timeUnknown: data?.time_unknown ?? false, place: data?.birth_place ?? '',
  }
}

export async function saveProfile(id: string, v: BirthInput) {
  const { error } = await supabase!.from('profiles').upsert({
    id, display_name: v.name.trim() || null, birth_date: v.date || null, birth_time: v.timeUnknown ? null : v.time || null,
    time_unknown: v.timeUnknown, birth_place: v.place.trim() || null,
  })
  return !error
}
