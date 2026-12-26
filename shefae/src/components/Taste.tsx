import { useMemo } from 'react'
import { useT } from '../i18n'
import { birthSign } from '../services/sky'
import type { TestId, TestState } from '../services/test'

const planetOf: Record<TestId, 'sun' | 'mercury' | 'venus'> = { self_chart: 'sun', self_love: 'venus', self_marriage: 'venus', self_work: 'mercury', self_discovery: 'sun' }

/** A free first line of the result, computed from her birth date, and the names of the parts that are still closed. */
export function Taste({ id, state }: { id: TestId; state: TestState }) {
  const all = useT(), t = all.tests.taste, { planets, signs } = all.astrology
  const [planet, sign] = useMemo(() => {
    const first = birthSign(planetOf[id], state.date)
    return first !== null ? ([planetOf[id], first] as const) : (['sun', birthSign('sun', state.date)] as const)
  }, [id, state.date])
  return (
    <div className="taste">
      {sign !== null && <div className="taste-open"><span>{t.free}</span><strong>{t.line(planets[planet].name, signs[sign].name)}</strong><p>{planets[planet].text} {t.shows(signs[sign].style)}</p></div>}
      <h3>{t.closed}</h3>
      <ul>{all.tests.items[id].includes.map((x, i) => <li key={x}><svg viewBox="0 0 16 18" width="14" height="16" aria-hidden="true"><path d="M4 8V5.5a4 4 0 0 1 8 0V8" /><rect x="2" y="8" width="12" height="9" rx="2.5" /></svg><span>{x}</span><i aria-hidden="true" style={{ width: `${[86, 64, 78, 70, 58][i % 5]}%` }} /></li>)}</ul>
    </div>
  )
}
