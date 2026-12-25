import type { ReactNode } from 'react'
import { useT } from '../i18n'
import { houseOf, type Chart, type PlanetId } from '../services/astrology'
import { ChartWheel } from './ChartWheel'
import { Glyph } from './Glyph'
import { ReadingOffer } from './BuyLink'

const degree = (lon: number) => { const m = Math.floor((lon % 30) * 60 + 1e-6); return `${Math.floor(m / 60)}° ${String(m % 60).padStart(2, '0')}′` }

export function ChartResults({ chart, title, note, actions }: { chart: Chart; title: string; note?: string; actions: ReactNode }) {
  const t = useT(), r = t.chart.result, { signs, planets, houses } = t.astrology
  const sign = (lon: number) => signs[Math.floor(lon / 30)]
  const find = (id: PlanetId) => chart.planets.find((p) => p.id === id)!
  const house = (lon: number) => (chart.cusps ? houseOf(lon, chart.cusps) : -1)
  const three = [
    { k: 'sun', name: r.sun, lon: find('sun').longitude, text: planets.sun.text },
    { k: 'moon', name: r.moon, lon: find('moon').longitude, text: planets.moon.text },
    { k: 'asc', name: r.asc, lon: chart.ascendant, text: r.ascText },
  ]
  return (
    <>
      <section className="band lavender results-top">
        <div className="wrap">
          <div className="results-head"><div><h1 tabIndex={-1} id="results-title">{title}</h1>{note && <p className="notice">{note}</p>}</div><div className="row">{actions}</div></div>
          <div className="results-main">
            <ChartWheel chart={chart} />
            <ul className="three">{three.map((x) => (
              <li key={x.k}><h2>{x.name}</h2><strong>{x.lon === null ? r.noAsc : r.inSign(sign(x.lon).name)}</strong><p>{x.text} {x.lon !== null && r.style(sign(x.lon).style)}</p></li>
            ))}</ul>
          </div>
        </div>
      </section>
      <section className="band">
        <div className="wrap split even">
          <div>
            <h2>{r.planets}</h2>
            <table className="positions">
              <thead><tr><th>{r.planet}</th><th>{r.sign}</th><th>{r.degree}</th>{chart.cusps && <th>{r.house}</th>}</tr></thead>
              <tbody>{chart.planets.map((p) => (
                <tr key={p.id}><th scope="row"><Glyph id={p.id} />{planets[p.id].name}</th><td>{sign(p.longitude).name}</td><td><bdi dir="ltr">{degree(p.longitude)}</bdi>{p.retrograde && <small>{r.retro}</small>}</td>{chart.cusps && <td>{houses[house(p.longitude)].ordinal}</td>}</tr>
              ))}</tbody>
            </table>
          </div>
          <div>
            <h2>{r.houses}</h2>
            {chart.cusps ? <ol className="houses">{chart.cusps.map((c, i) => {
              const inside = chart.planets.filter((p) => house(p.longitude) === i)
              return <li key={i} className={inside.length ? 'full' : ''}><span>{i + 1}</span><div><strong>{houses[i].word}</strong> <span>{r.inSign(sign(c).name)}</span><p>{inside.length ? inside.map((p) => planets[p.id].name).join('، ') : r.emptyHouse}</p></div></li>
            })}</ol> : <p>{r.noHouses}</p>}
          </div>
        </div>
      </section>
      <section className="band sage">
        <div className="wrap">
          <h2>{r.interpretations}</h2>
          <div className="interp">{chart.planets.map((p, i) => {
            const h = house(p.longitude)
            return <details key={p.id} open={i < 2}><summary><Glyph id={p.id} />{planets[p.id].name} {r.inSign(sign(p.longitude).name)}</summary>
              <p>{planets[p.id].text} {r.style(sign(p.longitude).style)} {h >= 0 && r.area(houses[h].ordinal, houses[h].area)}</p></details>
          })}</div>
          <ReadingOffer title={r.full} productId="chart">{r.fullText}</ReadingOffer>
        </div>
      </section>
    </>
  )
}
