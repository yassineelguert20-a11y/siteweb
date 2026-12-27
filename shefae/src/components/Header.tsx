import { Logo } from './Logo'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { Link, type Page } from '../router'

export const navPages = ['home', 'chart', 'love', 'energy', 'awareness', 'readings', 'shop', 'account'] as const


export function Header({ page }: { page: Page }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const toggle = useRef<HTMLButtonElement>(null)
  const current = page === 'article' ? 'awareness' : page === 'checkout' ? 'shop' : page === 'order' ? 'account' : page

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="top">
      <div className="top-row">
        <Link to="home" className="brand" dir="ltr" onClick={() => setOpen(false)}><Logo /></Link>
        <button ref={toggle} className="menu-toggle" aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen(!open)}>
          {open ? t.common.close : t.common.menu}
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d={open ? 'M4 4l12 12M16 4L4 16' : 'M2 6h16M2 13h11'} /></svg>
        </button>
        <nav id="site-nav" aria-label={t.common.mainNav} data-open={open}>
          {navPages.map((p) => (
            <Link key={p} to={p} aria-current={current === p ? 'page' : undefined} onClick={() => setOpen(false)}>{t.nav[p]}</Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
