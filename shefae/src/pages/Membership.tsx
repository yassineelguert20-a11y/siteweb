import { prices } from '../config'
import { useFormat, useT } from '../i18n'
import { PageHead } from '../components/PageHead'
import { Lock, PatreonButton, VerifyButton } from '../components/Patreon'
import { canVerify, useMembership } from '../services/membership'

export function Membership() {
  const t = useT(), m = t.membership, f = useFormat(), state = useMembership()
  return (
    <>
      <PageHead tone="lavender" title={m.title} lead={m.lead} />
      <section className="band lavender flush"><div className="wrap plans">
        <section className="plan"><h2>{m.free.title}</h2><p>{m.free.price}</p><ul className="ticks">{m.free.items.map((x) => <li key={x}>{x}</li>)}</ul></section>
        <section className="plan premium"><h2>{m.premium.title}</h2><p>{m.premium.price(t.services.dollars(prices.membership))}</p><ul className="ticks">{m.premium.items.map((x) => <li key={x}>{x}</li>)}</ul>
          <div className="row"><PatreonButton kind="subscribe" /><PatreonButton kind="manage" /></div>
          <p className="fine">{t.services.priceNote(f.date(prices.asOf))}</p></section>
        <section className="plan later"><h2>{m.onSiteTitle}</h2>{state !== 'member' && <Lock label={m.required} />}
          <ul className="ticks">{m.onSite.map((x) => <li key={x}>{x}</li>)}</ul><p className="fine">{m.soon}</p></section>
      </div></section>
      <section className="band"><div className="wrap split">
        <div><h2>{m.statusTitle}</h2><p role="status">{m.status[state]}</p>{state !== 'member' && (canVerify ? <VerifyButton /> : <p className="fine">{m.verifySoon}</p>)}</div>
        <div><h2>{m.stepsTitle}</h2><ol className="steps">{m.steps.map((s) => <li key={s.title}><strong>{s.title}</strong><p>{s.text}</p></li>)}</ol></div>
      </div></section>
      <section className="band sage"><div className="wrap split"><h2>{m.faqTitle}</h2><div className="interp one">{m.faq.map((q) => <details key={q.q}><summary>{q.q}</summary><p>{q.a}</p></details>)}</div></div></section>
    </>
  )
}
