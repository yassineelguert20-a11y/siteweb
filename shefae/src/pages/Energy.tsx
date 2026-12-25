import { useMemo } from 'react'
import { useFormat, useT } from '../i18n'
import { moonWeek, skyAt } from '../services/sky'
import { useJournal } from '../services/journal'
import { DailyPanels } from '../components/DailyPanels'
import { JournalComposer } from '../components/JournalComposer'
import { MoonIcon } from '../components/Moon'
import { PageHead } from '../components/PageHead'
import { PremiumGate } from '../components/Patreon'

export function Energy() {
  const t = useT(), e = t.energy, f = useFormat(), { inCloud } = useJournal()
  const now = useMemo(() => new Date(), [])
  const sky = useMemo(() => skyAt(now), [now])
  const week = useMemo(() => moonWeek(now), [now])
  const prompt = t.daily.phases[sky.moon.phase].prompt
  return (
    <>
      <PageHead tone="sage" title={e.title} lead={f.day(now)}><MoonIcon elongation={sky.moon.elongation} className="big" /></PageHead>
      <section className="band sage flush"><div className="wrap"><DailyPanels sky={sky} /><p className="fine">{e.source}</p></div></section>
      <section className="band">
        <div className="wrap">
          <div className="sec-head"><h2>{e.week}</h2><p>{e.weekNote}</p></div>
          <ol className="week">{week.map((d, i) => (
            <li key={i} aria-current={i === 0 ? 'date' : undefined}><span>{f.weekday(d.date)}</span><MoonIcon elongation={d.elongation} /><strong>{t.astrology.signs[d.sign].name}</strong><span>{t.daily.phases[d.phase].name}</span></li>
          ))}</ol>
          <h3 className="sub">{e.next}</h3>
          <ul className="plain">{sky.turning.map((q) => <li key={+q.date}>{e.turning(t.daily.phases[q.phase].name, f.moment(q.date))}</li>)}</ul>
        </div>
      </section>
      <section className="band lavender"><div className="wrap split"><div><h2>{prompt}</h2><p>{inCloud ? t.journal.privacyCloud : t.journal.privacy}</p></div><JournalComposer prompt={prompt} draftKey="energy" /></div></section>
      <section className="band"><div className="wrap"><PremiumGate title={e.personal}>{e.personalText}</PremiumGate></div></section>
    </>
  )
}
