/** Small scenes for the five doors on the home page. viewBox 200x240, anchored to the bottom. */
const leaf = (x: number, y: number, r: number, fill: string, s = 1) => (
  <path transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`} d="M0 0C-16-14-14-44 0-60C14-44 16-14 0 0Z" fill={fill} />
)
const art = {
  chart: <>
    <path d="M100 13Q100.800 17.200 105 18Q100.800 18.800 100 23Q99.200 18.800 95 18Q99.200 17.200 100 13Z" fill="#FFFDF6" />
    <g className="a-turn"><circle cx="100" cy="112" r="70" fill="#F8F5EF" /><circle cx="100" cy="112" r="67" fill="#B8ABCB" />
    {Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30 + 15} 100 112)`} d="M150 112h18" stroke="#F8F5EF" strokeWidth="2" />)}
    <circle cx="100" cy="112" r="51" fill="#F8F5EF" /><circle cx="100" cy="112" r="48.5" fill="#8E80AE" />
    <g fill="#F3E1BC"><circle cx="100" cy="112" r="15" />{Array.from({ length: 8 }, (_, i) => <path key={i} transform={`rotate(${i * 45} 100 112)`} d={i % 2 ? 'M97.500 95.800L100 90.500L102.500 95.800Z' : 'M97.500 95.800L100 86.500L102.500 95.800Z'} />)}</g>
    <circle cx="69.5" cy="73" r="8.5" fill="#D3B0AB" /><circle cx="139" cy="142.5" r="11.5" fill="#8E80AE" /><path transform="translate(139.600 142.500) rotate(-20)" d="M3-8A8.500 8.500 0 1 0 3 8A6.800 6.800 0 1 1 3-8Z" fill="#F8F5EF" /></g>
    <path d="M0 214C60 196 140 200 200 218V240H0Z" fill="#A3B395" />
  </>,
  love: <>
    <path d="M100 240C100 170 58 160 70 96M100 240C100 170 142 160 130 96" fill="none" stroke="#869878" strokeWidth="3" />
    {leaf(82, 176, -70, '#869878', .8)}{leaf(118, 176, 70, '#869878', .8)}{leaf(92, 206, -60, '#A3B395', .7)}{leaf(108, 206, 60, '#A3B395', .7)}
    {[[70, 98, 12], [130, 98, -12]].map(([x, y, r]) => <g key={x} className="a-sway"><g transform={`translate(${x} ${y}) rotate(${r}) scale(1.15)`}><path d="M-26 4C-30-26-14-46 0-50C14-46 30-26 26 4C18-4 10-4 0 4C-10-4-18-4-26 4Z" fill={x < 100 ? '#C99F99' : '#F8F5EF'} /><path d="M0-50C14-46 30-26 26 4C18-4 10-4 0 4C8-14 8-34 0-50Z" fill="#786B64" opacity=".14" /></g></g>)}
  </>,
  marriage: <>
    <g className="a-breathe"><circle cx="78" cy="104" r="46" fill="#F8F5EF" /><circle cx="122" cy="104" r="46" fill="#D3B0AB" opacity=".75" />
    <path d="M100 63.6a46 46 0 0 1 0 80.8a46 46 0 0 1 0-80.8z" fill="#F3E4DF" /></g>
    <path d="M0 206C50 182 150 182 200 206V240H0Z" fill="#B8ABCB" /><path className="a-drift" d="M40 214h52M106 214h54M66 226h66" stroke="#F8F5EF" strokeWidth="3" strokeLinecap="round" opacity=".8" />
  </>,
  work: <>
    <circle className="a-float" cx="136" cy="78" r="28" fill="#F8F5EF" />
    <path d="M0 200C50 150 90 150 120 176S180 190 200 172V240H0Z" fill="#C3CEB8" />
    <g className="a-sway low"><path d="M100 240V120" stroke="#6F8062" strokeWidth="4" />
    {leaf(100, 214, -58, '#869878')}{leaf(100, 214, 58, '#6F8062')}{leaf(100, 180, -50, '#869878', .85)}{leaf(100, 180, 50, '#6F8062', .85)}{leaf(100, 150, -40, '#869878', .7)}{leaf(100, 150, 40, '#6F8062', .7)}{leaf(100, 124, 0, '#869878', .8)}</g>
  </>,
  partner: <>
    <circle cx="100" cy="86" r="50" fill="#F8F5EF" />
    <path d="M0 196C60 168 140 168 200 196V240H0Z" fill="#A3B395" />
    <path d="M58 240C52 190 60 150 92 128M142 240C148 190 140 150 108 128" fill="none" stroke="#6F8062" strokeWidth="3.5" strokeLinecap="round" />
    {leaf(56, 200, -62, '#869878', .7)}{leaf(144, 200, 62, '#6F8062', .7)}{leaf(64, 164, -40, '#869878', .6)}{leaf(136, 164, 40, '#6F8062', .6)}
    <g className="a-breathe"><path d="M94 132C70 126 62 100 74 82C92 88 102 108 94 132Z" fill="#C99F99" /><path d="M106 132C130 126 138 100 126 82C108 88 98 108 106 132Z" fill="#B8ABCB" /><path d="M100 134C88 116 90 94 100 80C110 94 112 116 100 134Z" fill="#E8D5D2" /></g>
  </>,
  palm: <>
    <circle cx="100" cy="118" r="82" fill="#F8F5EF" opacity=".65" />
    <g fill="#D9BDB4"><rect x="62" y="76" width="19" height="84" rx="9.5" /><rect x="83" y="56" width="20" height="100" rx="10" /><rect x="105" y="62" width="20" height="96" rx="10" /><rect x="127" y="84" width="17" height="80" rx="8.5" />
      <path d="M62 142C62 136 144 136 144 144V178C144 206 132 216 128 240H78C74 218 66 208 52 190L34 164C28 154 40 146 48 153L62 166Z" /></g>
    <path d="M72 162C92 150 116 154 134 146M68 176C92 164 116 178 136 182M84 158C98 176 98 196 88 216" fill="none" stroke="#786B64" strokeWidth="2.4" strokeLinecap="round" />
    <path className="a-float" d="M103 24a12 12 0 1 0 0 22a15 15 0 0 1 0-22z" fill="#786B64" opacity=".6" />
  </>,
  energy: <>
    <circle className="a-ring" cx="100" cy="104" r="66" fill="none" stroke="#F8F5EF" strokeWidth="3" opacity=".7" /><circle cx="100" cy="104" r="46" fill="#F8F5EF" opacity=".55" />
    <g className="a-breathe"><path d="M100 150C74 134 74 92 100 66C126 92 126 134 100 150Z" fill="#E8D5D2" /><path d="M96 152C64 150 48 122 52 96C80 100 98 122 96 152Z" fill="#D3B0AB" /><path d="M104 152C136 150 152 122 148 96C120 100 102 122 104 152Z" fill="#C99F99" />
    <path d="M94 156C66 166 40 154 30 134C56 128 82 136 94 156Z" fill="#B8ABCB" /><path d="M106 156C134 166 160 154 170 134C144 128 118 136 106 156Z" fill="#A797BE" /></g>
    <path d="M0 170H200V240H0Z" fill="#A3B395" /><path className="a-drift" d="M46 184h108M66 200h68M84 216h32" stroke="#F8F5EF" strokeWidth="3" strokeLinecap="round" opacity=".8" />
  </>,
  dreams: <>
    <path className="a-float" d="M118 40a46 46 0 1 0 28 76a52 52 0 0 1-28-76z" fill="#F8F5EF" />
    {[[52, 52, 3], [156, 62, 3.5], [40, 112, 2.5], [164, 128, 2.5], [138, 34, 2.5]].map(([x, y, r], i) => <circle key={x} className="a-star" style={{ animationDelay: `${-i * 0.9}s` }} cx={x} cy={y} r={r} fill="#F8F5EF" />)}
    <path className="a-drift" d="M-14 178L0 178C16 152 48 152 60 168C74 140 118 142 126 168C146 154 182 160 200 182L214 182V240H-14Z" fill="#F8F5EF" opacity=".75" /><path d="M0 208C30 184 64 190 82 204C112 184 160 188 200 210V240H0Z" fill="#E8D5D2" />
  </>,
  self: <>
    <g className="a-float"><path d="M100 42a30 30 0 1 0 0 60a38 38 0 0 1 0-60z" fill="#F8F5EF" transform="rotate(20 100 72)" /></g>
    <path d="M0 146H200V240H0Z" fill="#B8ABCB" opacity=".55" /><path d="M0 140C40 124 70 128 100 136S170 142 200 134V150H0Z" fill="#A3B395" />
    <path d="M100 156a24 24 0 1 0 0 48a32 32 0 0 1 0-48z" fill="#F8F5EF" opacity=".7" transform="rotate(-20 100 180)" />
    <path className="a-drift" d="M52 172h34M118 186h44M70 212h62" stroke="#F8F5EF" strokeWidth="3" strokeLinecap="round" opacity=".75" />
  </>,
}
export type ArtId = keyof typeof art
/** The picture of a product. self_love uses the picture of love, and so on. */
export const artFor = (id: string): ArtId => { const name = id.replace(/^self_/, ''); return hasArt(name) ? name : 'self' }
export const hasArt = (id: string): id is ArtId => id in art
export const ArchArt = ({ id }: { id: ArtId }) => <svg viewBox="0 0 200 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true">{art[id]}</svg>
