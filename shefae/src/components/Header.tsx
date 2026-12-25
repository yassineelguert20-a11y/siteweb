import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { Link, type Page } from '../router'

export const navPages = ['home', 'chart', 'love', 'energy', 'awareness', 'readings', 'shop', 'account'] as const

export const Mark = () => (
  <svg className="mark" viewBox="0 0 32 32" aria-hidden="true">
    <path d="M20 4a12.5 12.5 0 1 0 0 24A14 14 0 0 1 20 4z" fill="currentColor" />
    <path d="M18 17c1-5 4-8 10-9-1 6-4 9-10 9zM18 18c4-1 7 0 9 4-4 1-7 0-9-4z" fill="currentColor" opacity=".55" />
  </svg>
)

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
        <Link to="home" className="brand" dir="ltr" onClick={() => setOpen(false)}><Mark />{t.brand}</Link>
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
