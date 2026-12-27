/**
 * The energy of a day, read from the real sky at local noon, so it stays the same all day.
 * The Moon covers about 13° in a day: an angle within 6.6° of exact at noon is exact during this day.
 * The rating is a fixed rule, never random: easy angles raise it, tense ones lower it.
 */
import { Body, EclipticGeoMoon, SunPosition } from 'astronomy-engine'
import { isRetrograde, longitude, moonAt } from './sky'

export type MoonPlanet = 'sun' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn'
export type SlowPair = 'sun-jupiter' | 'venus-jupiter' | 'sun-mars' | 'sun-saturn' | 'venus-saturn' | 'mars-saturn'
export type Slowed = 'mercury' | 'venus' | 'mars'
export interface DayEnergy {
  score: number; kind: 'good' | 'mixed' | 'hard'; sign: number; phase: number
  /** Strongest first. */
  angles: { planet: MoonPlanet; way: 'flow' | 'clash'; weight: number }[]
  slow: { pair: SlowPair; weight: number }[]
  retrograde: Slowed[]
}

const bodies = { mercury: Body.Mercury, venus: Body.Venus, mars: Body.Mars, jupiter: Body.Jupiter, saturn: Body.Saturn } as const
const weights: Record<MoonPlanet, [flow: number, clash: number]> = { sun: [1, -.8], mercury: [.6, -.6], venus: [1.5, -.6], mars: [.8, -1.6], jupiter: [1.6, -.4], saturn: [.7, -1.6] }
/** Tense when they meet; the others are easy when they meet. */
const heavy = ['mars', 'saturn']
const slowPairs: [SlowPair, 'flow' | 'clash', number][] = [['sun-jupiter', 'flow', .8], ['venus-jupiter', 'flow', .8], ['sun-mars', 'clash', -.7], ['sun-saturn', 'clash', -.7], ['venus-saturn', 'clash', -.6], ['mars-saturn', 'clash', -.9]]
/** How at ease the Moon is in each sign, by tradition. */
const ease = [0, .6, 0, .6, .2, 0, .2, -.6, .3, -.6, 0, .2]

function angle(a: number, b: number, orb: number, heavyPair: boolean): 'flow' | 'clash' | null {
  const gap = Math.abs(((a - b + 540) % 360) - 180), near = (x: number) => Math.abs(gap - x) <= orb
  if (near(60) || near(120)) return 'flow'
  if (near(90) || near(180)) return 'clash'
  return near(0) ? (heavyPair ? 'clash' : 'flow') : null
}

export function energyOf(day: Date): DayEnergy {
  const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12)
  const moon = EclipticGeoMoon(noon).lon, { sign, phase } = moonAt(noon)
  const at = { sun: SunPosition(noon).elon, ...Object.fromEntries(Object.entries(bodies).map(([k, b]) => [k, longitude(b, noon)])) } as Record<MoonPlanet, number>
  const angles = (Object.keys(weights) as MoonPlanet[]).flatMap((planet) => {
    const way = angle(moon, at[planet], 6.6, heavy.includes(planet))
    return way ? [{ planet, way, weight: weights[planet][way === 'flow' ? 0 : 1] }] : []
  }).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
  const slow = slowPairs.flatMap(([pair, wanted, weight]) => {
    const [a, b] = pair.split('-') as MoonPlanet[]
    return angle(at[a], at[b], 3, heavy.includes(b)) === wanted ? [{ pair, weight }] : []
  })
  const retrograde = (['mercury', 'venus', 'mars'] as const).filter((k) => isRetrograde(bodies[k], noon))
  const sum = 6 + ease[sign] + [...angles, ...slow].reduce((n, x) => n + x.weight, 0) - retrograde.length * .4
  const score = Math.max(2, Math.min(10, Math.round(sum)))
  return { score, kind: score >= 7 ? 'good' : score >= 5 ? 'mixed' : 'hard', sign, phase, angles, slow, retrograde }
}
