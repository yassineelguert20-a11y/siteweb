import { useT } from '../i18n'
import { Link } from '../router'
import { Mark } from './Header'

export function Footer() {
  const t = useT()
  const group = (title: string, items: readonly (keyof typeof t.nav)[]) => (
    <div><h2>{title}</h2><ul>{items.map((p) => <li key={p}><Link to={p}>{t.nav[p]}</Link></li>)}</ul></div>
  )
  return (
    <footer className="foot">
      <div className="wrap foot-grid">
        <div className="foot-about"><Link to="home" className="brand" dir="ltr"><Mark />{t.brand}</Link><p>{t.footer.about}</p></div>
        {group(t.footer.explore, ['chart', 'love', 'energy', 'awareness'])}
        {group(t.footer.yours, ['shop', 'readings', 'journal', 'account', 'contact'])}
        <div className="foot-note"><p>{t.footer.rights}</p>
          <p dir="ltr">Designed &amp; Developed by <a href="https://wa.me/212720030906" target="_blank" rel="noopener">Lumistore</a></p></div>
      </div>
    </footer>
  )
}
