import { useState, type ReactNode } from 'react'
import { config } from '../config'
import { useT } from '../i18n'
import { Link } from '../router'
import { canVerify, useMembership, verifyUrl } from '../services/membership'

/** Opens the configured Patreon page. Never grants access by itself. */
export function PatreonButton({ kind }: { kind: 'subscribe' | 'manage' }) {
  const t = useT()
  const [note, setNote] = useState(false)
  const url = kind === 'subscribe' ? config.patreonMembershipUrl : config.patreonCreatorUrl
  const cls = `btn ${kind === 'subscribe' ? '' : 'quiet'}`
  const label = t.membership[kind]
  if (url) return <a className={cls} href={url} target="_blank" rel="noopener noreferrer">{label}<span className="sr"> ({t.common.newTab})</span></a>
  return (
    <span className="patreon-missing">
      <button className={cls} onClick={() => setNote(true)}>{label}</button>
      <span role="status">{note && t.membership.missing}</span>
    </span>
  )
}

export const VerifyButton = () => {
  const t = useT()
  return canVerify ? <a className="btn quiet" href={verifyUrl}>{t.membership.verify}</a> : null
}

/** Frame around every premium feature: states plainly that verification is required. */
export function PremiumGate({ title, children }: { title: string; children: ReactNode }) {
  const t = useT()
  const state = useMembership()
  return (
    <aside className="gate">
      <div><h3>{title}</h3><p>{children}</p></div>
      {state === 'member' ? <p className="gate-state">{t.membership.memberSoon}</p> : (
        <div className="gate-state"><Lock label={t.membership.required} /><Link className="btn quiet" to="membership">{t.membership.learn}</Link></div>
      )}
    </aside>
  )
}

export const Lock = ({ label }: { label: string }) => (
  <span className="lock"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 9h10v8H5zM7 9V6.5a3 3 0 0 1 6 0V9" /></svg>{label}</span>
)
