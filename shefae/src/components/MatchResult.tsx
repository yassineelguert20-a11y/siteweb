import { useEffect, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import { matchOf, savedSign } from '../services/marriage'
import { ReadingOffer } from './BuyLink'
import { SignGlyph } from './SignGlyph'

/** Her sign, the sign that suits her, and why. `children`: what stands below the text. */
export function MatchResult({ sign, children }: { sign: number; children?: ReactNode }) {
  const t = useT(), m = t.marriage, { signs } = t.astrology, match = matchOf(sign), text = m.texts[sign]
  return (
    <div className="match">
      <div className="match-pair">
        <figure><span className="arch"><SignGlyph sign={sign} /></span><figcaption><span>{m.yours}</span><strong>{signs[sign].name}</strong></figcaption></figure>
        <svg className="match-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 0Q56 44 100 50Q56 56 50 100Q44 56 0 50Q44 44 50 0Z" /></svg>
        <figure className="his"><span className="arch"><SignGlyph sign={match} /></span><figcaption><span>{m.best}</span><strong>{signs[match].name}</strong></figcaption></figure>
      </div>
      <div className="match-text">
        <h3 tabIndex={-1}>{signs[sign].name} و{signs[match].name}</h3>
        <p>{text.why}</p>
        <h4>{m.care}</h4><p>{text.care}</p>
        <p className="fine">{m.note}</p>
        {children}
      </div>
      <ReadingOffer title={t.moods.match.title} productId="partner">{t.moods.match.text}</ReadingOffer>
    </div>
  )
}

/** On her account page, once she has a saved result. */
export function SavedMatch({ userId }: { userId: string }) {
  const m = useT().marriage
  const [sign, setSign] = useState<number | null>(null)
  useEffect(() => { let live = true; savedSign(userId).then((s) => { if (live) setSign(s) }); return () => { live = false } }, [userId])
  if (sign === null) return null
  return <section className="band rose"><div className="wrap"><div className="sec-head"><h2>{m.account}</h2></div><MatchResult sign={sign}><Link className="more" to="home-marriage">{m.again}</Link></MatchResult></div></section>
}
