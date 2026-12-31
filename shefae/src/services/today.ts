/** The local date, also on a page that stays open past midnight, and the text of the day. */
import { useEffect, useState } from 'react'

const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5)
/** Local noon: what belongs to a day must not change in the middle of it. */
export const noonOf = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12)
/** One of the texts by the date: two days in a row never give the same one. */
export const pickDaily = <T,>(day: Date, first: T, more: readonly T[]): T => [first, ...more][dayNumber(day) % (more.length + 1)]

/** Now, renewed when a new day has begun: phones keep pages open for days. */
export function useToday() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const check = () => setNow((old) => { const d = new Date(); return dayNumber(d) === dayNumber(old) ? old : d })
    const timer = setInterval(check, 60_000)
    document.addEventListener('visibilitychange', check); addEventListener('pageshow', check)
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', check); removeEventListener('pageshow', check) }
  }, [])
  return now
}
