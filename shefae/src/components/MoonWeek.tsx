import { useMemo } from 'react'
import { useFormat, useT } from '../i18n'
import { moonWeek, type skyAt } from '../services/sky'
import { MoonIcon } from './Moon'

/** The moon over the next seven days, and its next two turning points. Used at home and on the energy page. */
export function MoonWeek({ now, sky, tone = '' }: { now: Date; sky: ReturnType<typeof skyAt>; tone?: string }) {
  const t = useT(), e = t.energy, f = useFormat()
  const week = useMemo(() => moonWeek(now), [now])
  return (
    <section className={`band ${tone}`}>
      <div className="wrap">
        <div className="sec-head"><h2>{e.week}</h2><p>{e.weekNote}</p></div>
        <ol className="week">{week.map((d, i) => (
          <li key={i} aria-current={i === 0 ? 'date' : undefined}><span>{f.weekday(d.date)}</span><MoonIcon elongation={d.elongation} /><strong>{t.astrology.signs[d.sign].name}</strong><span>{t.daily.phases[d.phase].name}</span></li>
        ))}</ol>
        <h3 className="sub">{e.next}</h3>
        <ul className="plain">{sky.turning.map((q) => <li key={+q.date}>{e.turning(t.daily.phases[q.phase].name, f.moment(q.date))}</li>)}</ul>
      </div>
    </section>
  )
}
