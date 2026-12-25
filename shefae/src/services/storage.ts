import { useEffect, useState } from 'react'

/** State kept in this browser only. Works in memory when storage is blocked. */
export function useStoredState<T>(key: string, initial: T, area: 'local' | 'session' = 'local') {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = (area === 'local' ? localStorage : sessionStorage).getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch { return initial }
  })
  const [persisted, setPersisted] = useState(true)
  useEffect(() => {
    try {
      ;(area === 'local' ? localStorage : sessionStorage).setItem(key, JSON.stringify(value))
      setPersisted(true)
    } catch { setPersisted(false) }
  }, [key, value, area])
  return [value, setValue, persisted] as const
}
