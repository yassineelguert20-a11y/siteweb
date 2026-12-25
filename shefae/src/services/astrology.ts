/**
 * Birth chart service.
 * The browser never calculates or guesses a chart: it asks the server (POST {apiBase}/chart),
 * which calls the real provider and returns this normalised shape. See server/astrology.mjs.
 */
import { config } from '../config'

export const planetIds = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const
export type PlanetId = (typeof planetIds)[number]

export interface BirthInput { name: string; date: string; time: string; timeUnknown: boolean; place: string }

export interface Chart {
  /** Ecliptic longitudes in degrees, tropical zodiac, 0 = start of Aries. */
  planets: { id: PlanetId; longitude: number; retrograde: boolean }[]
  /** null when the birth time is unknown. */
  ascendant: number | null
  /** 12 house cusps, first house first. null when the birth time is unknown. */
  cusps: number[] | null
}

export type ChartResult =
  | { status: 'ok'; chart: Chart }
  | { status: 'not_configured' }
  | { status: 'error' }

export async function requestChart(input: BirthInput): Promise<ChartResult> {
  if (!config.apiBase) return { status: 'not_configured' }
  try {
    const res = await fetch(`${config.apiBase}/chart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (res.status === 501) return { status: 'not_configured' }
    if (!res.ok) return { status: 'error' }
    return { status: 'ok', chart: (await res.json()) as Chart }
  } catch { return { status: 'error' } }
}

/** Index 0-11 of the house holding a longitude. */
export function houseOf(longitude: number, cusps: number[]) {
  return cusps.findIndex((c, i) => {
    const span = (cusps[(i + 1) % 12] - c + 360) % 360
    return (longitude - c + 360) % 360 < span
  })
}

/**
 * Sample chart: the real sky over Cairo on 14 May 1996, 07:20 (scripts/sample-chart.mjs).
 * It belongs to nobody and is always labelled as a sample in the interface.
 */
export const sampleChart: Chart = {
  ascendant: 73.63,
  cusps: Array.from({ length: 12 }, (_, i) => (60 + i * 30) % 360),
  planets: [
    { id: 'sun', longitude: 53.65, retrograde: false },
    { id: 'moon', longitude: 14.1, retrograde: false },
    { id: 'mercury', longitude: 55, retrograde: true },
    { id: 'venus', longitude: 87.6, retrograde: false },
    { id: 'mars', longitude: 38.54, retrograde: false },
    { id: 'jupiter', longitude: 287.51, retrograde: true },
    { id: 'saturn', longitude: 4.03, retrograde: false },
    { id: 'uranus', longitude: 304.57, retrograde: true },
    { id: 'neptune', longitude: 297.7, retrograde: true },
    { id: 'pluto', longitude: 241.97, retrograde: true },
  ],
}
