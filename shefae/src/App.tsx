import { useEffect, useRef, type ComponentType } from 'react'
import { LocaleProvider, useT } from './i18n'
import { JournalProvider } from './services/journal'
import { useRoute, type Page } from './router'
import { Header } from './components/Header'
import { PaidOrder } from './components/PaidOrder'
import { SignedIn } from './components/SignedIn'
import { Footer } from './components/Footer'
import { Home } from './pages/Home'
import { ChartPage } from './pages/Chart'
import { Love } from './pages/Love'
import { Energy } from './pages/Energy'
import { Checkout } from './pages/Checkout'
import { TestPage } from './pages/Test'
import { OrderPage } from './pages/Order'
import { AccountPage } from './pages/Account'
import { Review } from './pages/Review'
import { Admin } from './pages/Admin'
import { Policies } from './pages/Policies'
import { Shop } from './pages/Shop'
import { AuthProvider } from './services/auth'
import { countVisit } from './services/visits'
import { Contact } from './pages/Contact'
import { JournalPage } from './pages/Journal'

export type PageProps = { param: string }

const views: Record<Page, ComponentType<PageProps>> = {
  home: Home, chart: ChartPage, love: Love, energy: Energy,
  journal: JournalPage, contact: Contact, shop: Shop, test: TestPage, checkout: Checkout, order: OrderPage, account: AccountPage, review: Review, admin: Admin, policies: Policies,
}

function Shell() {
  const t = useT()
  const { page, param } = useRoute()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const View = views[page]

  useEffect(() => { countVisit() }, [])

  useEffect(() => {
    const name = page === 'test' ? t.home.discover.title : page === 'checkout' ? t.checkout.title : page === 'order' ? t.order.title : page === 'review' ? t.review.title : page === 'admin' ? t.admin.title : page === 'policies' ? t.policies.title : t.nav[page]
    document.title = page === 'home' ? t.brand : `${name} | ${t.brand}`
    // Links such as #love-compatibility go straight to that section.
    const target = param && !['test', 'checkout', 'order'].includes(page) ? document.getElementById(`${page}-${param}`) : null
    if (target) target.scrollIntoView()
    else scrollTo(0, 0)
    if (!first.current) main.current?.focus({ preventScroll: true })
    first.current = false
    if (!target) return
    // Sections above it may still be loading: stay on it while they grow, until she moves the page herself.
    const grow = new ResizeObserver(() => target.scrollIntoView({ behavior: 'instant' }))
    const moves = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const
    const stop = () => { grow.disconnect(); clearTimeout(timer); moves.forEach((m) => removeEventListener(m, stop)) }
    const timer = setTimeout(stop, 6000)
    moves.forEach((m) => addEventListener(m, stop, { passive: true }))
    if (main.current) grow.observe(main.current)
    return stop
  }, [page, param, t])

  return (
    <>
      <button className="skip" onClick={() => main.current?.focus()}>{t.common.skip}</button>
      <Header page={page} />
      <SignedIn page={page} />
      <PaidOrder page={page} />
      <main ref={main} tabIndex={-1} key={page + (page === 'test' || page === 'checkout' ? param : page === 'order' ? param.split('.')[0] : '')}><View param={param} /></main>
      <Footer />
    </>
  )
}

export const App = () => (
  <LocaleProvider><AuthProvider><JournalProvider><Shell /></JournalProvider></AuthProvider></LocaleProvider>
)
