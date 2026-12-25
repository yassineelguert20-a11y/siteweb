import { useFormat, useT } from '../i18n'
import type { skyAt } from '../services/sky'
import { MoonIcon } from './Moon'

export function DailyPanels({ sky }: { sky: ReturnType<typeof skyAt> }) {
  const t = useT(), e = t.energy, f = useFormat()
  const { phases, messages } = t.daily, { signs, planets } = t.astrology
  const phase = phases[sky.moon.phase], sign = signs[sky.moon.sign]
  const next = sky.turning[0]
  return (
    <div className="daily">
      <article className="message"><h3>{e.message}</h3><p>{messages[sky.moon.sign]}</p></article>
      <article className="moon"><MoonIcon elongation={sky.moon.elongation} /><div><h3>{e.moon}</h3><strong>{e.moonLine(phase.name, sign.name)}</strong><p>{e.lit(sky.moon.lit)}. {e.ingress(signs[sky.ingress.sign].name, f.moment(sky.ingress.date))}</p></div></article>
      <article><h3>{e.sky}</h3><strong>{e.sun(signs[sky.sunSign].name)}</strong><p>{sky.retrograde.length ? e.retrograde(sky.retrograde.map((p) => planets[p].name).join('، ')) : e.direct} {e.turning(phases[next.phase].name, f.dayMonth(next.date))}.</p></article>
      <article><h3>{e.reflection}</h3><strong>{phase.prompt}</strong><p>{phase.text}</p></article>
    </div>
  )
}
