import { useT } from '../i18n'
import { houseOf, type Chart } from '../services/astrology'
import { GlyphPath } from './Glyph'

const fills = ['#E8D5D2', '#DCE3D5', '#DDD6E8', '#F1EBE1']
const aspects = [[60, 4, '#869878'], [90, 6, '#C08E88'], [120, 6, '#869878'], [180, 7, '#C08E88']] as const

export function ChartWheel({ chart }: { chart: Chart }) {
  const t = useT()
  const start = chart.ascendant ?? 0
  // Ascendant on the left, zodiac running counter-clockwise.
  const pt = (lon: number, r: number) => { const a = ((180 - (lon - start)) * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r] as const }
  const line = (lon: number, r1: number, r2: number) => { const [a, b] = pt(lon, r1), [c, d] = pt(lon, r2); return `M${a} ${b}L${c} ${d}` }
  const sector = (a: number, r1: number, r2: number) => {
    const p = [pt(a, r2), pt(a + 30, r2), pt(a + 30, r1), pt(a, r1)]
    return `M${p[0]}A${r2} ${r2} 0 0 0 ${p[1]}L${p[2]}A${r1} ${r1} 0 0 1 ${p[3]}Z`
  }
  // Spread glyphs that would overlap; the tick still marks the true degree.
  const spots = [...chart.planets].sort((a, b) => a.longitude - b.longitude).map((p) => ({ ...p, at: p.longitude }))
  for (let k = 0; k < 60; k++) spots.forEach((p, i) => {
    const n = spots[(i + 1) % spots.length], gap = ((n.at - p.at + 540) % 360) - 180
    if (gap < 13) { p.at -= (13 - gap) / 4; n.at += (13 - gap) / 4 }
  })
  const links = chart.planets.flatMap((a, i) => chart.planets.slice(i + 1).flatMap((b) => {
    const d = Math.abs(((a.longitude - b.longitude + 540) % 360) - 180)
    const hit = aspects.find(([deg, orb]) => Math.abs(d - deg) <= orb)
    return hit ? [{ key: a.id + b.id, d: `M${pt(a.longitude, 142)}L${pt(b.longitude, 142)}`, c: hit[2] }] : []
  }))
  const label = `${t.chart.result.wheel}. ` + chart.planets.map((p) => `${t.astrology.planets[p.id].name}: ${t.astrology.signs[Math.floor(p.longitude / 30)].name}${chart.cusps ? `، ${t.astrology.houses[houseOf(p.longitude, chart.cusps)].ordinal}` : ''}`).join('. ')
  return (
    <svg className="wheel" viewBox="-330 -330 660 660" role="img" aria-label={label}>
      <circle r="322" fill="#FFFDF9" />
      {t.astrology.signs.map((s, i) => {
        const [x, y] = pt(i * 30 + 15, 286)
        return <g key={s.name}><path d={sector(i * 30, 252, 320)} fill={fills[i % 4]} stroke="#F8F5EF" strokeWidth="2" /><text x={x} y={y + 6} textAnchor="middle">{s.name}</text></g>
      })}
      <circle r="252" fill="none" stroke="#786B64" /><circle r="142" fill="none" stroke="#786B64" strokeOpacity=".4" />
      {chart.cusps?.map((c, i) => {
        const span = (chart.cusps![(i + 1) % 12] - c + 360) % 360, [x, y] = pt(c + span / 2, 158)
        return <g key={i}><path d={line(c, 142, 252)} stroke="#786B64" strokeOpacity=".28" /><text className="num" x={x} y={y + 5} textAnchor="middle">{i + 1}</text></g>
      })}
      {links.map((l) => <path key={l.key} d={l.d} stroke={l.c} strokeWidth="1.4" opacity=".7" />)}
      {chart.ascendant !== null && <g><path d={line(start, 180, 252)} stroke="#5E524C" strokeWidth="3" /><circle cx={pt(start, 252)[0]} cy="0" r="6" fill="#5E524C" /></g>}
      {spots.map((p) => {
        const [x, y] = pt(p.at, 208)
        return <g key={p.id}><path d={line(p.longitude, 240, 252)} stroke="#453B36" strokeWidth="2.5" /><g transform={`translate(${x} ${y})`}><circle r="19" fill="#F8F5EF" stroke="#786B64" strokeOpacity=".35" /><g transform="translate(-13 -13) scale(1.08)" color="#453B36"><GlyphPath id={p.id} /></g></g></g>
      })}
    </svg>
  )
}
