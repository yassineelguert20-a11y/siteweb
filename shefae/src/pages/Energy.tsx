import { useMemo } from 'react'
import { useFormat, useT } from '../i18n'
import { skyAt } from '../services/sky'
import { useToday } from '../services/today'
import { useJournal } from '../services/journal'
import { DayReading } from '../components/DayReading'
import { DailyPanels, reflectionOf } from '../components/DailyPanels'
import { JournalComposer } from '../components/JournalComposer'
import { MoonIcon } from '../components/Moon'
import { MoonWeek } from '../components/MoonWeek'
import { PageHead } from '../components/PageHead'

export function Energy() {
  const t = useT(), e = t.energy, f = useFormat(), { inCloud } = useJournal()
  const now = useToday()
  const sky = useMemo(() => skyAt(now), [now])
  const { prompt } = reflectionOf(t, now)
  return (
    <>
      <PageHead tone="sage" title={e.title} lead={f.day(now)}><MoonIcon elongation={sky.moon.elongation} className="big" /></PageHead>
      <section className="band sage flush"><div className="wrap"><DayReading now={now} /><DailyPanels sky={sky} now={now} /><p className="fine">{e.source}</p></div></section>
      <MoonWeek now={now} sky={sky} />
      <section className="band lavender"><div className="wrap split"><div><h2>{prompt}</h2><p>{inCloud ? t.journal.privacyCloud : t.journal.privacy}</p></div><JournalComposer prompt={prompt} draftKey="energy" /></div></section>
    </>
  )
}
