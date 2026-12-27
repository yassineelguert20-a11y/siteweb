import { useMemo } from 'react'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import { skyAt } from '../services/sky'
import { ArticleList } from '../components/ArticleList'
import { Doors } from '../components/Doors'
import { Garden } from '../components/Garden'
import { HeroSky } from '../components/HeroSky'
import { DayScore } from '../components/DayReading'
import { energyOf } from '../services/energy'
import { DailyPanels } from '../components/DailyPanels'
import { Services } from '../components/Services'

export function Home() {
  const t = useT(), h = t.home, f = useFormat()
  const now = useMemo(() => new Date(), [])
  const sky = useMemo(() => skyAt(now), [now])
  const day = useMemo(() => energyOf(now), [now])
  const lead = t.articles[0]
  return (
    <>
      <section className="hero">
        <HeroSky elongation={sky.moon.elongation} sign={sky.moon.sign} />
        <Garden />
        <div className="wrap hero-text">
          <h1>{h.title}</h1>
          <p className="lead">{h.lead}</p>
          <div className="row"><Link className="btn" to="chart">{h.ctaChart}</Link>
            <button className="btn quiet" onClick={() => document.getElementById('discover')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>{h.ctaBrand}</button></div>
          <p className="moon-now">{h.moonNow(t.daily.phases[sky.moon.phase].name, t.astrology.signs[sky.moon.sign].name)}</p>
        </div>
      </section>

      <section className="band sage today">
        <div className="wrap">
          <div className="sec-head"><h2>{h.energy.title}</h2><p>{f.day(now)}</p></div>
          <DayScore day={day} />
          <DailyPanels sky={sky} />
          <Link className="more" to="energy">{h.energy.more}</Link>
        </div>
      </section>

      <section className="band" id="discover">
        <div className="wrap">
          <div className="sec-head"><h2>{h.discover.title}</h2><p>{h.discover.lead}</p></div>
          <Doors />
        </div>
      </section>

      <Services />

      <section className="band rose">
        <div className="wrap split">
          <div className="feature">
            <h2>{h.awareness.title}</h2><p>{h.awareness.lead}</p>
            <blockquote><p>{lead.lead}</p><Link to={`article-${lead.id}`}>{lead.title}</Link></blockquote>
            <Link className="more" to="awareness">{h.awareness.all}</Link>
          </div>
          <ArticleList ids={t.articles.slice(1).map((a) => a.id)} />
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="sec-head"><h2>{h.readings.title}</h2><p>{h.readings.lead}</p></div>
          <ul className="reading-rows">
            {t.readings.map((r) => <li key={r.id}><Link to={`readings-${r.id}`}><strong>{r.title}</strong><span>{r.summary}</span></Link></li>)}
          </ul>
          <Link className="more" to="readings">{h.readings.all}</Link>
        </div>
      </section>

      <section className="band lavender">
        <div className="wrap invite">
          <h2>{h.space.title}</h2>
          <div><p className="lead">{h.space.text}</p>
            <div className="row"><Link className="btn" to="account">{h.space.cta}</Link><Link className="btn quiet" to="journal">{t.journal.open}</Link></div></div>
        </div>
      </section>
    </>
  )
}
