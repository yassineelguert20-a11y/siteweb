import { useT } from '../i18n'
import { moonPath } from './Moon'

/** Small four-point stars around the moon: x, y, size. */
const stars = [[-292, -262, 9], [-150, -306, 6], [268, -278, 11], [306, -96, 6], [-318, -84, 7], [-300, 178, 9], [284, 206, 8], [170, 300, 5], [20, -318, 5]]

/** Tonight's moon inside a ring of signs; the sign it is crossing sits at the top. */
export function HeroSky({ elongation, sign }: { elongation: number; sign: number }) {
  const { signs } = useT().astrology
  const R = 262
  return (
    <svg className="hero-sky" viewBox="-330 -330 660 660" aria-hidden="true">
      <defs>
        <radialGradient id="lit" cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#FFFEFA" /><stop offset="1" stopColor="#EFE6DF" /></radialGradient>
        <clipPath id="disc"><circle r="196" /></clipPath>
      </defs>
      <circle className="halo" r="312" fill="#F8F5EF" opacity=".28" />
      <circle className="halo two" r="228" fill="#F8F5EF" opacity=".38" />
      <circle r={R} fill="none" stroke="#786B64" strokeOpacity=".32" />
      <circle r="196" fill="#CDC3DC" />
      <path d={moonPath(elongation, 196)} fill="url(#lit)" />
      <g clipPath="url(#disc)" fill="#B9A9B4" opacity=".2">
        <ellipse cx="-62" cy="-66" rx="62" ry="50" transform="rotate(-20 -62 -66)" /><ellipse cx="38" cy="-78" rx="40" ry="32" />
        <ellipse cx="82" cy="-18" rx="38" ry="46" /><ellipse cx="-104" cy="24" rx="44" ry="70" transform="rotate(12 -104 24)" />
        <circle cx="6" cy="112" r="17" /><ellipse cx="-30" cy="58" rx="38" ry="26" /><circle cx="118" cy="52" r="15" />
      </g>
      <g fill="#FFFDF6">{stars.map(([x, y, r], i) => <g key={x} transform={`translate(${x} ${y})`}><path className="a-star" style={{ animationDelay: `${-i * 1.3}s` }} d={`M0 ${-r}Q${r * 0.16} ${-r * 0.16} ${r} 0Q${r * 0.16} ${r * 0.16} 0 ${r}Q${-r * 0.16} ${r * 0.16} ${-r} 0Q${-r * 0.16} ${-r * 0.16} 0 ${-r}Z`} /></g>)}</g>
      {signs.map((s, i) => {
        // The zodiac runs counter-clockwise, as it does on a birth chart.
        const a = ((-90 - (i - sign) * 30) * Math.PI) / 180, on = i === sign
        const x = Math.cos(a) * R, y = Math.sin(a) * R
        return (
          <g key={s.name} className={`sign ${Math.sin(a) > 0.8 ? 'low' : ''}`} style={{ animationDelay: `${0.3 + ((i - sign + 12) % 12) * 0.09}s` }} transform={`translate(${x} ${y})`}>
            <circle r={on ? 7 : 3.5} fill={on ? '#5E524C' : '#A3968F'} />
            <text textAnchor="middle" x={Math.cos(a) * 34} y={Math.sin(a) * 26 + 6} className={on ? 'on' : ''}>{s.name}</text>
          </g>
        )
      })}
    </svg>
  )
}
