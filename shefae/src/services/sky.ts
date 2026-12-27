/**
 * Real positions of the sky for a given moment, computed with astronomy-engine.
 * Geocentric, tropical zodiac, ecliptic of date. Nothing here is personal to the visitor.
 */
import {
  Body, EclipticGeoMoon, GeoVector, Illumination, MoonPhase, NextMoonQuarter, RotateVector,
  Rotation_EQJ_ECT, SearchMoonQuarter, SphereFromVector, SunPosition,
} from 'astronomy-engine'

export const signOf = (longitude: number) => Math.floor((((longitude % 360) + 360) % 360) / 30)

/** 0 new, 1 waxing crescent, 2 first quarter, 3 waxing gibbous, 4 full, 5 waning gibbous, 6 last quarter, 7 waning crescent */
export function phaseIndex(elongation: number) {
  const near = (a: number) => Math.abs(((elongation - a + 540) % 360) - 180) < 6
  for (let i = 0; i < 4; i++) if (near(i * 90)) return i * 2
  return Math.floor(elongation / 90) * 2 + 1
}

export const longitude = (body: Body, date: Date) =>
  SphereFromVector(RotateVector(Rotation_EQJ_ECT(date), GeoVector(body, date, true))).lon

export const isRetrograde = (body: Body, date: Date) => {
  const d = longitude(body, new Date(+date + 864e5)) - longitude(body, date)
  return ((d + 540) % 360) - 180 < 0
}

function nextMoonIngress(date: Date) {
  const sign = signOf(EclipticGeoMoon(date).lon)
  let lo = +date, hi = lo
  do { lo = hi; hi += 6 * 36e5 } while (signOf(EclipticGeoMoon(new Date(hi)).lon) === sign)
  while (hi - lo > 3e4) {
    const mid = (lo + hi) / 2
    if (signOf(EclipticGeoMoon(new Date(mid)).lon) === sign) lo = mid
    else hi = mid
  }
  return { date: new Date(hi), sign: (sign + 1) % 12 }
}

export function moonAt(date: Date) {
  const elongation = MoonPhase(date)
  return { elongation, phase: phaseIndex(elongation), sign: signOf(EclipticGeoMoon(date).lon) }
}

export function skyAt(date: Date) {
  let quarter = SearchMoonQuarter(date)
  const turning = [quarter, (quarter = NextMoonQuarter(quarter))].map((q) => ({ phase: q.quarter * 2, date: q.time.date }))
  return {
    moon: { ...moonAt(date), lit: Math.round(Illumination(Body.Moon, date).phase_fraction * 100) },
    sunSign: signOf(SunPosition(date).elon),
    ingress: nextMoonIngress(date),
    turning,
    retrograde: ([['mercury', Body.Mercury], ['venus', Body.Venus], ['mars', Body.Mars]] as const)
      .filter(([, b]) => isRetrograde(b, date)).map(([id]) => id),
  }
}

export function moonWeek(from: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i, 12)
    return { date, ...moonAt(date) }
  })
}

/**
 * The sign of the Sun, Mercury or Venus on a birth date, or null when it changed sign around that day.
 * The window covers every place on Earth, so a sign shown here is always the one in the full result.
 */
export function birthSign(planet: 'sun' | 'mercury' | 'venus', date: string): number | null {
  const at = (t: number) => { const d = new Date(t); return signOf(planet === 'sun' ? SunPosition(d).elon : longitude(planet === 'venus' ? Body.Venus : Body.Mercury, d)) }
  const start = Date.parse(`${date}T00:00:00Z`) - 14 * 36e5, found = new Set<number>()
  for (let h = 0; h <= 50; h += 5) found.add(at(start + h * 36e5))
  return found.size === 1 ? [...found][0] : null
}
