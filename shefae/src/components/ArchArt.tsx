/** Small scenes for the five doors on the home page. viewBox 200x240, anchored to the bottom. */
const leaf = (x: number, y: number, r: number, fill: string, s = 1) => (
  <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 0C-16-14-14-44 0-60C14-44 16-14 0 0Z" fill={fill} />
)
const art = {
  chart: <>
    <circle cx="100" cy="112" r="74" fill="#F8F5EF" /><circle cx="100" cy="112" r="74" fill="none" stroke="#786B64" /><circle cx="100" cy="112" r="52" fill="none" stroke="#786B64" strokeOpacity=".5" />
    {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; return <path key={i} d={`M${100 + 52 * Math.cos(a)} ${112 + 52 * Math.sin(a)}L${100 + 74 * Math.cos(a)} ${112 + 74 * Math.sin(a)}`} stroke="#786B64" strokeOpacity=".5" /> })}
    <path d="M56 85L144 100L88 162Z" fill="#E8D5D2" stroke="#786B64" strokeOpacity=".6" /><circle cx="56" cy="85" r="6" fill="#786B64" /><circle cx="144" cy="100" r="8" fill="#B8ABCB" /><circle cx="88" cy="162" r="6" fill="#D3B0AB" />
    <path d="M0 214C60 196 140 200 200 218V240H0Z" fill="#A3B395" />
  </>,
  love: <>
    <path d="M100 240C100 170 58 160 70 96M100 240C100 170 142 160 130 96" fill="none" stroke="#869878" strokeWidth="3" />
    {leaf(82, 176, -70, '#869878', .8)}{leaf(118, 176, 70, '#869878', .8)}{leaf(92, 206, -60, '#A3B395', .7)}{leaf(108, 206, 60, '#A3B395', .7)}
    {[[70, 98, 12], [130, 98, -12]].map(([x, y, r]) => <g key={x} transform={`translate(${x} ${y}) rotate(${r}) scale(1.15)`}><path d="M-26 4C-30-26-14-46 0-50C14-46 30-26 26 4C18-4 10-4 0 4C-10-4-18-4-26 4Z" fill={x < 100 ? '#C99F99' : '#F8F5EF'} /><path d="M0-50C14-46 30-26 26 4C18-4 10-4 0 4C8-14 8-34 0-50Z" fill="#786B64" opacity=".14" /></g>)}
  </>,
  marriage: <>
    <circle cx="78" cy="104" r="46" fill="#F8F5EF" /><circle cx="122" cy="104" r="46" fill="#D3B0AB" opacity=".75" />
    <path d="M100 63.6a46 46 0 0 1 0 80.8a46 46 0 0 1 0-80.8z" fill="#F3E4DF" />
    <path d="M0 206C50 182 150 182 200 206V240H0Z" fill="#B8ABCB" /><path d="M40 214h52M106 214h54M66 226h66" stroke="#F8F5EF" strokeWidth="3" strokeLinecap="round" opacity=".8" />
  </>,
  work: <>
    <circle cx="136" cy="78" r="28" fill="#F8F5EF" />
    <path d="M0 200C50 150 90 150 120 176S180 190 200 172V240H0Z" fill="#C3CEB8" />
    <path d="M100 240V120" stroke="#6F8062" strokeWidth="4" />
    {leaf(100, 214, -58, '#869878')}{leaf(100, 214, 58, '#6F8062')}{leaf(100, 180, -50, '#869878', .85)}{leaf(100, 180, 50, '#6F8062', .85)}{leaf(100, 150, -40, '#869878', .7)}{leaf(100, 150, 40, '#6F8062', .7)}{leaf(100, 124, 0, '#869878', .8)}
  </>,
  self: <>
    <path d="M100 42a30 30 0 1 0 0 60a38 38 0 0 1 0-60z" fill="#F8F5EF" transform="rotate(20 100 72)" />
    <path d="M0 146H200V240H0Z" fill="#B8ABCB" opacity=".55" /><path d="M0 140C40 124 70 128 100 136S170 142 200 134V150H0Z" fill="#A3B395" />
    <path d="M100 156a24 24 0 1 0 0 48a32 32 0 0 1 0-48z" fill="#F8F5EF" opacity=".7" transform="rotate(-20 100 180)" />
    <path d="M52 172h34M118 186h44M70 212h62" stroke="#F8F5EF" strokeWidth="3" strokeLinecap="round" opacity=".75" />
  </>,
}
export type ArtId = keyof typeof art
export const ArchArt = ({ id }: { id: ArtId }) => <svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{art[id]}</svg>
