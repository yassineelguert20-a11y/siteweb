/**
 * Adapter for a real astrology calculation API.
 * Each provider has its own request and response format, so the two mapping functions below are
 * the only code to edit when you choose one. Until ASTRO_API_URL is set the route answers 501
 * and the site tells the visitor that calculation is not available. It never makes up positions.
 */
const PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']

/** Our form -> provider request. The provider (or a geocoder you add here) resolves place to coordinates and historical time zone. */
const toProvider = (i) => ({ date: i.date, time: i.timeUnknown ? null : i.time, place: i.place, zodiac: 'tropical' })

/** Provider response -> the Chart type in src/services/astrology.ts. */
const fromProvider = (r) => ({ planets: r.planets, ascendant: r.ascendant ?? null, cusps: r.cusps ?? null })

const isLongitude = (n) => typeof n === 'number' && n >= 0 && n < 360

export function validInput(i) {
  return !!i && /^\d{4}-\d{2}-\d{2}$/.test(i.date) && !Number.isNaN(Date.parse(i.date)) &&
    (i.timeUnknown === true || /^\d{2}:\d{2}$/.test(i.time)) &&
    typeof i.place === 'string' && i.place.trim().length > 0 && i.place.length <= 120
}

export function validChart(c) {
  return PLANETS.every((id) => c.planets?.some((p) => p.id === id && isLongitude(p.longitude) && typeof p.retrograde === 'boolean')) &&
    c.planets.length === PLANETS.length &&
    (c.ascendant === null || isLongitude(c.ascendant)) &&
    (c.cusps === null || (c.cusps.length === 12 && c.cusps.every(isLongitude)))
}

export async function computeChart(input, env, fetchFn = fetch) {
  if (!env.ASTRO_API_URL) return { status: 501, body: { error: 'not_configured' } }
  if (!validInput(input)) return { status: 400, body: { error: 'invalid_input' } }
  try {
    const res = await fetchFn(env.ASTRO_API_URL, {
      method: 'POST', signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.ASTRO_API_KEY}` },
      body: JSON.stringify(toProvider(input)),
    })
    if (!res.ok) throw new Error(`provider ${res.status}`)
    const chart = fromProvider(await res.json())
    if (input.timeUnknown) chart.ascendant = chart.cusps = null
    if (!validChart(chart)) throw new Error('unexpected provider format')
    return { status: 200, body: chart }
  } catch (e) {
    console.error('chart:', e.message) // never log birth data
    return { status: 502, body: { error: 'provider_failed' } }
  }
}
