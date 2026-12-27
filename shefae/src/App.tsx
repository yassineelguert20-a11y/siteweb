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
import { Awareness } from './pages/Awareness'
import { ArticlePage } from './pages/Article'
import { Readings } from './pages/Readings'
import { Checkout } from './pages/Checkout'
import { TestPage } from './pages/Test'
import { OrderPage } from './pages/Order'
import { AccountPage } from './pages/Account'
import { Review } from './pages/Review'
import { Shop } from './pages/Shop'
import { AuthProvider } from './services/auth'
import { Contact } from './pages/Contact'
import { JournalPage } from './pages/Journal'

export type PageProps = { param: string }

const views: Record<Page, ComponentType<PageProps>> = {
  home: Home, chart: ChartPage, love: Love, energy: Energy, awareness: Awareness,
  article: ArticlePage, readings: Readings, journal: JournalPage, contact: Contact, shop: Shop, test: TestPage, checkout: Checkout, order: OrderPage, account: AccountPage, review: Review,
}

function Shell() {
  const t = useT()
  const { page, param } = useRoute()
  const main = useRef<HTMLElement>(null)
  const first = useRef(true)
  const View = views[page]

  useEffect(() => {
    const article = page === 'article' && t.articles.find((a) => a.id === param)
    const name = article ? article.title : page === 'article' ? t.nav.awareness : page === 'test' ? t.home.discover.title : page === 'checkout' ? t.checkout.title : page === 'order' ? t.order.title : page === 'review' ? t.review.title : t.nav[page]
    document.title = page === 'home' ? t.brand : `${name} | ${t.brand}`
    // Links such as #readings-career go straight to that section.
    const target = param && !['article', 'test', 'checkout', 'order'].includes(page) ? document.getElementById(`${page}-${param}`) : null
    if (target) target.scrollIntoView()
    else scrollTo(0, 0)
    if (!first.current) main.current?.focus({ preventScroll: true })
    first.current = false
  }, [page, param, t])

  return (
    <>
      <button className="skip" onClick={() => main.current?.focus()}>{t.common.skip}</button>
      <Header page={page} />
      <SignedIn page={page} />
      <PaidOrder page={page} />
      <main ref={main} tabIndex={-1} key={page + (page === 'article' || page === 'test' || page === 'checkout' ? param : page === 'order' ? param.split('.')[0] : '')}><View param={param} /></main>
      <Footer />
    </>
  )
}

export const App = () => (
  <LocaleProvider><AuthProvider><JournalProvider><Shell /></JournalProvider></AuthProvider></LocaleProvider>
)
