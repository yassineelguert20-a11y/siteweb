/**
 * The year 2027 for a birth date, from real positions (astronomy-engine), worked out in the browser.
 * Houses are counted from the Sun sign. Jupiter is in Leo until 25 July 2027 and in Virgo after it; Saturn is in Aries all year.
 */
import { Body, EclipticGeoMoon, SunPosition } from 'astronomy-engine'
import { loadProfile, saveProfile } from './profile'
import { longitude, signOf } from './sky'
import { countries, OTHER } from './test'

export const YEAR = 2027
export interface Birth { date: string; time: string; timeUnknown: boolean; zone: string }
export const noBirth: Birth = { date: '', time: '', timeUnknown: false, zone: '' }

/** The country list, started on the one this device is in. */
export const hereZone = () => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return countries.some(([, c]) => c === z) ? z : OTHER } catch { return OTHER } }

/** A wall clock time in a time zone as a moment. */
function moment(date: string, time: string, zone: string) {
  const wall = Date.parse(`${date}T${time}:00Z`), tz = zone && zone !== OTHER ? zone : undefined
  const shown = (t: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(t).map((x) => [x.type, +x.value]))
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)
  }
  let t = wall
  for (let i = 0; i < 2; i++) t += wall - shown(t)
  return new Date(t)
}

const gap = (a: number, b: number) => ((a - b + 540) % 360) - 180
/** The days of 2027 on which a planet stands exactly at one of these angles to her Sun. */
function days(planet: Body, sun: number, angles: number[]) {
  const found: Date[] = []
  let before = longitude(planet, new Date(Date.UTC(YEAR, 0, 1, 12)))
  for (let d = 2; d <= 365; d++) {
    const at = new Date(Date.UTC(YEAR, 0, d, 12)), now = longitude(planet, at)
    for (const a of angles) { const x = gap(before, sun + a), y = gap(now, sun + a); if (x * y <= 0 && Math.abs(x - y) < 20) found.push(at) }
    before = now
  }
  return found
}
/** In order, and at least ten days apart. */
const spread = (list: Date[], max: number) => list.sort((a, b) => +a - +b).reduce<Date[]>((out, d) => (out.some((x) => Math.abs(+x - +d) < 10 * 864e5) ? out : [...out, d]), []).slice(0, max)

export function yearFor(b: Birth) {
  const at = moment(b.date, b.timeUnknown ? '12:00' : b.time, b.zone), sun = SunPosition(at).elon, sign = signOf(sun)
  const moonOn = (d: Date) => signOf(EclipticGeoMoon(d).lon)
  const moon = !b.timeUnknown ? moonOn(at) : moonOn(moment(b.date, '00:01', b.zone)) === moonOn(moment(b.date, '23:59', b.zone)) ? moonOn(at) : null
  const house = (s: number) => (s - sign + 12) % 12
  const easy = spread([...days(Body.Jupiter, sun, [0, 60, -60, 120, -120]).slice(0, 2), ...days(Body.Venus, sun, [0, 120])], 3)
  const saturn = days(Body.Saturn, sun, [0, 90, -90, 180]), hard = spread(saturn.length ? saturn : days(Body.Mars, sun, [0, 90, -90, 180]), 2)
  return { sign, moon, first: house(4), second: house(5), slow: house(0), easy, hard: hard.filter((d) => !easy.some((e) => Math.abs(+e - +d) < 5 * 864e5)) }
}

/** Her date waits in this browser while she signs in, also when Google takes her to another page. */
const KEY = 'shefae.year'
export const yearBirth = {
  get(): Birth | null { try { const b = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return typeof b?.date === 'string' && b.date ? { ...noBirth, ...b } : null } catch { return null } },
  set(b: Birth) { try { localStorage.setItem(KEY, JSON.stringify(b)) } catch { /* stays on this page only */ } },
  clear() { try { localStorage.removeItem(KEY) } catch { /* nothing was kept */ } },
}
/** Keeps her birth date in her account when none is there yet. Never replaces one. */
export async function keepBirth(userId: string, b: Birth) {
  const p = await loadProfile(userId)
  if (p && !p.date) await saveProfile(userId, { ...p, date: b.date, time: b.timeUnknown ? '' : b.time, timeUnknown: b.timeUnknown })
}
