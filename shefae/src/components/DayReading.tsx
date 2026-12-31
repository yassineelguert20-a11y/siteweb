import { useMemo } from 'react'
import { useT } from '../i18n'
import { energyOf, type DayEnergy } from '../services/energy'
import { pickDaily } from '../services/today'
import { useStoredState } from '../services/storage'

/** The answer first: how the day is, and its rating out of ten. */
export function DayScore({ day, now }: { day: DayEnergy; now: Date }) {
  const all = useT(), t = all.dayEnergy, kind = t.kinds[day.kind]
  return (
    <div className={`day-score ${day.kind}`}>
      <div><h3>{t.verdict}</h3><strong>{kind.name}</strong></div>
      <div><h3>{t.score}</h3><strong>{t.outOf(day.score)}</strong>
        <span className="leaves" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} className={i < day.score ? 'on' : ''} />)}</span></div>
      <p>{pickDaily(now, kind.line, all.fresh.kinds[day.kind])}</p>
    </div>
  )
}

export function DayReading({ now }: { now: Date }) {
  const all = useT(), t = all.dayEnergy, { signs } = all.astrology
  const day = useMemo(() => energyOf(now), [now])
  const [mine, setMine] = useStoredState<number | null>('shefae.sign', null)
  const sign = t.signs[day.sign], angles = day.angles.map((a) => ({ ...a, ...t.moon[a.planet][a.way] }))
  const slow = day.slow.map((s) => ({ ...t.slow[s.pair], weight: s.weight })), back = day.retrograde.map((p) => t.retrograde[p])
  const strengths = [...angles.filter((a) => a.way === 'flow').slice(0, 2).map((a) => a.point), ...sign.good, ...slow.filter((s) => s.weight > 0).map((s) => s.point)]
  const challenges = [...angles.filter((a) => a.way === 'clash').slice(0, 2).map((a) => a.point), sign.hard, ...slow.filter((s) => s.weight < 0).map((s) => s.point), ...back.map((b) => b.point)]
  const known = mine !== null && mine >= 0 && mine < 12 ? mine : null, house = (day.sign - (known ?? 0) + 12) % 12
  return (
    <div className="day">
      <DayScore day={day} now={now} />
      <div className="day-about"><h3>{t.about}</h3>
        <p>{sign.text}</p>
        {angles.length > 0 && <p>{angles.slice(0, 2).map((a) => a.text).join(' ')}</p>}
        <p>{t.phases[day.phase]}</p></div>
      <div className="day-two">
        <div><h3>{t.strengths}</h3><ul className="ticks">{strengths.map((x) => <li key={x}>{x}</li>)}</ul></div>
        <div><h3>{t.challenges}</h3><ul className="ticks care">{challenges.map((x) => <li key={x}>{x}</li>)}</ul></div>
      </div>
      <div className="day-tip"><h3>{t.tip}</h3>
        {angles[0] && <p>{angles[0].tip}</p>}
        <p>{pickDaily(now, sign.tip, all.fresh.tips[day.sign])}</p>
        <div className="day-mine">
          <div className="field"><label htmlFor="day-sign">{t.personal.label}</label>
            <select id="day-sign" value={known ?? ''} onChange={(e) => setMine(e.target.value === '' ? null : Number(e.target.value))}><option value="">{t.personal.none}</option>{signs.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}</select></div>
          <div aria-live="polite">{known !== null && <><strong>{t.personal.title(signs[known].name)}</strong><p>{pickDaily(now, t.houses[house], all.fresh.houses[house])}</p></>}</div>
        </div></div>
      <details><summary>{t.why}</summary><p>{t.whyList} {[t.moonIn(signs[day.sign].name), ...angles.map((a) => a.name), ...slow.map((s) => s.name), ...back.map((b) => b.name)].join('، ')}.</p><p>{t.whyText}</p></details>
    </div>
  )
}
