import { useT } from '../i18n'
import { Link } from '../router'
import { Logo } from './Logo'

export function Footer() {
  const t = useT()
  const group = (title: string, items: readonly (keyof typeof t.nav)[]) => (
    <div><h2>{title}</h2><ul>{items.map((p) => <li key={p}><Link to={p}>{t.nav[p]}</Link></li>)}</ul></div>
  )
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div className="foot-about"><Link to="home" className="brand" dir="ltr"><Logo /></Link><p>{t.footer.about}</p></div>
        {group(t.footer.explore, ['chart', 'love', 'energy'])}
        {group(t.footer.yours, ['shop', 'journal', 'account', 'contact'])}
        <div className="foot-note"><ul className="foot-legal">{(['privacy', 'terms', 'refund'] as const).map((x) => <li key={x}><Link to={`policies-${x}`}>{t.policies.links[x]}</Link></li>)}</ul><p>{t.footer.rights}</p>
          <p dir="ltr">Designed &amp; Developed by <a href="https://wa.me/212720030906" target="_blank" rel="noopener">Lumistore</a></p></div>
      </div>
    </footer>
  )
}
