/** Drawn garden: rolling sage ground and stems. Light comes from the moon, upper left. */
type Kind = 'bell' | 'seed' | 'bud' | 'leaf'
interface StemProps { x: number; y: number; h: number; lean: number; kind: Kind; tone: string; bloom?: string; delay?: number }

function Stem({ x, y, h, lean, kind, tone, bloom = '#D3B0AB', delay = 0 }: StemProps) {
  const at = (t: number) => [2 * (1 - t) * t * lean * 0.15 + t * t * lean, -(2 * (1 - t) * t * h * 0.55 + t * t * h)] as const
  const [tx, ty] = at(1)
  const leaves = kind === 'leaf' ? [0.25, 0.4, 0.55, 0.7, 0.84] : [0.28, 0.46]
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="stem" style={{ animationDelay: `${delay}s` }}>
        <path d={`M0 0Q${lean * 0.15} ${-h * 0.55} ${tx} ${ty}`} fill="none" stroke={tone} strokeWidth={3} strokeLinecap="round" />
        {leaves.map((t, i) => {
          const [lx, ly] = at(t), s = (kind === 'leaf' ? 46 : 58) * (1 - t * 0.55)
          return [-1, 1].map((d) => (
            <path key={`${i}${d}`} transform={`translate(${lx} ${ly}) scale(${d} 1) rotate(${-24 - t * 16})`} fill={tone} opacity={d < 0 ? 1 : 0.82}
              d={`M0 0C${s * 0.3} ${-s * 0.34} ${s * 0.75} ${-s * 0.3} ${s} 0C${s * 0.7} ${s * 0.18} ${s * 0.3} ${s * 0.18} 0 0Z`} />
          ))
        })}
        <g transform={`translate(${tx} ${ty}) rotate(${lean * 0.22})`}>
          {kind === 'bell' && <>
            <path d="M-26 4C-30-26-14-46 0-50C14-46 30-26 26 4C18-4 10-4 0 4C-10-4-18-4-26 4Z" fill={bloom} />
            <path d="M0-50C14-46 30-26 26 4C18-4 10-4 0 4C8-14 8-34 0-50Z" fill="#786B64" opacity=".14" />
            <path d="M-6 3C-8-20-5-36 0-50C5-36 8-20 6 3C3 0-3 0-6 3Z" fill="#F8F5EF" opacity=".45" />
          </>}
          {kind === 'bud' && <>
            <path d="M0 6C-16-4-14-30 0-42C14-30 16-4 0 6Z" fill={bloom} />
            <path d="M0 6C-14 4-15-8-13-16C-6-12-1-4 0 6ZM0 6C14 4 15-8 13-16C6-12 1-4 0 6Z" fill={tone} />
          </>}
          {kind === 'seed' && Array.from({ length: 13 }, (_, i) => {
            const a = ((-200 + i * 18.3) * Math.PI) / 180, r = i % 2 ? 30 : 42
            return <g key={i}><path d={`M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}`} stroke={bloom} strokeWidth="1.4" /><circle cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="4" fill="#F8F5EF" /></g>
          })}
          {kind === 'leaf' && <path d="M0 4C-10-8-8-26 0-36C8-26 10-8 0 4Z" fill={tone} />}
        </g>
      </g>
    </g>
  )
}

const far = '#C3CEB8', mid = '#A3B395', near = '#869878', lav = '#B8ABCB', rose = '#D3B0AB'

export const Garden = () => (
  <svg className="garden" viewBox="0 0 1600 460" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path d="M0 250C240 170 470 190 760 262S1330 300 1600 190V460H0Z" fill="#E9E8E2" />
    <path d="M0 330C300 230 560 260 820 326S1340 330 1600 262V460H0Z" fill="#E2E7DB" />
    <Stem x={88} y={350} h={150} lean={26} kind="seed" tone={far} bloom={lav} delay={-2} />
    <Stem x={690} y={345} h={150} lean={-20} kind="leaf" tone={far} delay={-4} />
    <Stem x={1270} y={335} h={105} lean={-18} kind="seed" tone={far} bloom={rose} delay={-1} />
    <Stem x={170} y={410} h={190} lean={-34} kind="bell" tone={mid} bloom={rose} delay={-3} />
    <Stem x={34} y={420} h={200} lean={22} kind="leaf" tone={mid} delay={-5} />
    <Stem x={600} y={420} h={190} lean={30} kind="bud" tone={mid} bloom={lav} delay={-1.5} />
    <Stem x={1390} y={405} h={145} lean={26} kind="bell" tone={mid} bloom={lav} delay={-2.5} />
    <Stem x={1530} y={400} h={170} lean={-30} kind="seed" tone={mid} bloom={rose} delay={-3.5} />
    <path d="M0 400C260 340 520 350 830 402S1370 420 1600 352V460H0Z" fill="#DCE3D5" />
    <Stem x={262} y={452} h={170} lean={34} kind="bud" tone={near} bloom={rose} />
    <Stem x={330} y={456} h={110} lean={-20} kind="leaf" tone={near} delay={-2} />
    <Stem x={760} y={460} h={120} lean={22} kind="leaf" tone={near} delay={-4.4} />
    <Stem x={1476} y={452} h={150} lean={-26} kind="leaf" tone={near} delay={-1} />
  </svg>
)
