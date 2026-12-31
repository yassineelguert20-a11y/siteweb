import { question } from '../services/question'
import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import type { PageProps } from '../App'
import { instantSignUp, useAuth } from '../services/auth'
import { AuthForms } from './Account'
import { readTest, testReady } from '../services/test'
import type { ShopifyCheckout } from '@shopify/checkout-kit'
import { isDoor, callStore, clearPaying, errorCode, getPaying, justPaid, loadPayPal, orderKeys, preparedPage, preparePage, saveOrder, setPaying, useProducts, type OrderView, type PayPalButtons, type Prepared, type Product } from '../services/store'
import { useStoredState } from '../services/storage'
import { ArchArt, artFor } from '../components/ArchArt'
import { ProductsState } from '../components/BuyLink'
import { PageHead } from '../components/PageHead'
import { Price } from '../components/Price'

type Settings = { ready: boolean; clientId?: string; mode?: 'sandbox' | 'live' }
const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())

function Pay({ product, email, onBadEmail }: { product: Product; email: string; onBadEmail: () => void }) {
  const t = useT().checkout
  const [settings, setSettings] = useState<Settings | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'working'>('loading')
  const [message, setMessage] = useState('')
  const [attempt, setAttempt] = useState(0)
  const box = useRef<HTMLDivElement>(null)
  // PayPal keeps the first callbacks it is given, so they read the latest values from here.
  const latest = useRef({ email, onBadEmail }); latest.current = { email, onBadEmail }
  const text = (code: string) => (t.errors as Record<string, string>)[code] ?? t.errors.server

  useEffect(() => {
    let live = true, buttons: PayPalButtons | null = null, orderId = ''
    const say = (m: string) => { if (live) { setMessage(m); setState('ready') } }
    setState('loading'); setMessage('')
    ;(async () => {
      try {
        const s = await callStore<Settings>('paypal-create-order')
        if (!live) return
        setSettings(s)
        if (!s.ready) return
        const paypal = await loadPayPal(s.clientId!, product.currency)
        if (!live || !box.current) return
        buttons = paypal.Buttons({
          style: { shape: 'pill', color: 'gold', layout: 'vertical', label: 'pay', height: 50 },
          onClick: (_: unknown, actions: { resolve: () => unknown; reject: () => unknown }) => {
            if (validEmail(latest.current.email)) { setMessage(''); return actions.resolve() }
            latest.current.onBadEmail(); return actions.reject()
          },
          createOrder: async () => {
            try {
              const o = await callStore<{ order_id: string; secret: string; paypal_order_id: string }>('paypal-create-order', { product_id: product.id, email: latest.current.email.trim(), seen_price: product.price })
              orderId = o.order_id; saveOrder(o.order_id, o.secret)
              return o.paypal_order_id
            } catch (e) { say(text(errorCode(e))); throw e }
          },
          onApprove: async (_: unknown, actions: { restart: () => unknown }) => {
            if (live) { setState('working'); setMessage('') }
            try { await callStore('paypal-capture-order', orderKeys(orderId)) } catch (e) {
              if (errorCode(e) === 'declined') { say(text('declined')); return actions.restart() }
              // The payment may still have gone through: the order page asks the server for the truth.
            }
            location.hash = `order-${orderId}`
          },
          onCancel: () => { say(t.cancelled); if (orderId) callStore('store-order', { action: 'cancel', ...orderKeys(orderId) }).catch(() => {}) },
          onError: () => { if (live) { setState('ready'); setMessage((m) => m || t.errors.server) } },
        })
        await buttons.render(box.current)
        if (live) setState('ready')
      } catch (e) { if (live) { setState('ready'); setMessage(text(errorCode(e))) } }
    })()
    return () => { live = false; buttons?.close().catch(() => {}) }
  }, [product.id, product.price, product.currency, attempt])

  if (settings && !settings.ready) return <p className="notice">{t.off} <Link to="contact">{t.contact}</Link></p>
  return (
    <div className="pay" aria-busy={state !== 'ready'}>
      {settings?.mode === 'sandbox' && <p className="notice test-mode">{t.sandbox}</p>}
      {state === 'loading' && <p role="status" className="loading">{t.loading}</p>}
      {state === 'working' && <p role="status" className="loading">{t.working}</p>}
      <div ref={box} hidden={state === 'working'} dir="ltr" />
      <p role="alert" className="error">{message}</p>
      {message && !box.current?.childElementCount && <button className="btn quiet" onClick={() => setAttempt(attempt + 1)}>{t.retry}</button>}
    </div>
  )
}

const country = () => ({ 'Asia/Riyadh': 'SA', 'Asia/Dubai': 'AE', 'Africa/Casablanca': 'MA' })[Intl.DateTimeFormat().resolvedOptions().timeZone as string]
const WINDOW = 'shefae-pay'
/** Browsers inside apps (Instagram, TikTok…) cannot open a second window: there the page itself goes to Shopify. */
const inApp = () => /Instagram|GSA\/|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|Pinterest\/|Line\/|; wv\)/i.test(navigator.userAgent)

/** What the Shopify store accepts, as its own footer lists it. Icons: Shopify's payment_icons (MIT). Change this list when the store's methods change. */
const PAY_LOGOS = [['visa', 'Visa'], ['master', 'Mastercard'], ['american_express', 'American Express'], ['apple_pay', 'Apple Pay'], ['google_pay', 'Google Pay'], ['paypal', 'PayPal'], ['discover', 'Discover'], ['diners_club', 'Diners Club'], ['jcb', 'JCB']] as const

/** The turning moon of the opening screen (index.html), shown again while the payment page is being prepared. */
const moonHere = (on: boolean) => document.documentElement.classList.toggle('opening', on)
function moonIn(tab: Window, text: string) {
  try {
    const d = tab.document, css = [...document.querySelectorAll('style')].map((x) => x.textContent).find((x) => x?.includes('#splash')) ?? ''
    d.documentElement.className = 'opening'
    d.head.innerHTML = `<title>SHE FAE</title><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}
body{margin:0;background:#DDD6E8}#splash p{margin:0;font:400 17px/1.8 'IBM Plex Sans Arabic',Tahoma,sans-serif;color:#5E524C}@media (prefers-reduced-motion:reduce){#splash *{animation:none!important}}</style>`
    d.body.innerHTML = document.getElementById('splash')?.outerHTML ?? ''
    const p = d.createElement('p'); p.dir = 'rtl'; p.setAttribute('role', 'status'); p.textContent = text
    const box = d.getElementById('splash') ?? d.body; box.removeAttribute('aria-hidden'); box.append(p)
  } catch { /* only a waiting screen */ }
}

/** Shopify's payment page in a small window over the site (a tab on phones). It closes by itself after the payment. */
function ShopifyPay({ product, focus }: { product: Product; focus: boolean }) {
  const t = useT().checkout, { account } = useAuth()
  const key = `${product.id}|${product.price}|${account?.id ?? ''}`
  const [step, setStep] = useState<'idle' | 'loading' | 'open' | 'checking'>('idle')
  const [message, setMessage] = useState('')
  const button = useRef<HTMLButtonElement>(null)
  const refused = useRef(false)
  // She has just signed in: the form is gone, so take her to the payment button.
  useEffect(() => { if (focus) button.current?.focus() }, [])
  const kit = useRef<ShopifyCheckout>(null)
  const order = useRef('')
  const opened = useRef<Window | null>(null)
  // Loaded in advance, so nothing has to be fetched between the click and the window.
  useEffect(() => { import('@shopify/checkout-kit/shopify-checkout').catch(() => {}) }, [])
  useEffect(() => { preparePage(key, product, country()).catch(() => { /* asked again on the click, which shows the error */ }) }, [key])
  // Coming back with the browser's Back button must not leave the button busy.
  useEffect(() => { const back = () => { moonHere(false); kit.current?.close?.(); setStep('idle') }; addEventListener('pageshow', back); return () => removeEventListener('pageshow', back) }, [])

  useEffect(() => {
    const el = kit.current!, stop = new AbortController(), { signal } = stop
    const done = (id: string) => { if (signal.aborted) return; stop.abort(); clearPaying(id); el.close?.(); location.hash = `order-${id}` }
    // Only the server's answer counts as paid; Shopify's window only tells us when to look.
    let looking = false
    const look = async () => {
      const id = order.current
      if (!id || looking) return
      looking = true
      try { const { order: o } = await callStore<OrderView>('store-order', { action: 'view', ...orderKeys(id) }); if (o.status === 'paid' || o.status === 'pending') done(id) } catch { /* next time */ }
      looking = false
    }
    // She may have paid and come back with the Back button, or reopened this page.
    order.current = getPaying(product.id); look()
    addEventListener('pageshow', look, { signal })
    const every = setInterval(look, 4000)
    const shut = setInterval(() => { if (opened.current?.closed) { opened.current = null; el.close?.() } }, 700)
    el.addEventListener('complete', () => { const id = order.current; justPaid.add(id); setTimeout(() => done(id), 1500) }, { signal })
    el.addEventListener('error', () => { refused.current = true }, { signal })
    // The window is gone: ask the server a few times before saying that the payment did not go through.
    el.addEventListener('close', async () => {
      if (justPaid.has(order.current)) return
      setStep('checking')
      for (let i = 0; i < 3 && !signal.aborted; i++) { if (i) await new Promise((r) => setTimeout(r, 1800)); await look() }
      if (signal.aborted) return
      setStep('idle'); setMessage(refused.current ? t.failed : t.closed)
    }, { signal })
    return () => { stop.abort(); clearInterval(every); clearInterval(shut); el.close?.() }
  }, [product.id])

  const features = () => {
    const w = Math.min(560, screen.availWidth), h = Math.min(820, screen.availHeight * 0.92)
    return matchMedia('(pointer: fine)').matches ? `popup,width=${w},height=${h},left=${screenX + (outerWidth - w) / 2},top=${screenY + (outerHeight - h) / 2}` : undefined
  }
  /**
   * Shows Shopify's page in the window that already shows the moon.
   * The kit opens its window with window.open, and phones may refuse that once the click is over. So the kit is handed this window.
   */
  const show = (p: Prepared, tab: Window) => {
    saveOrder(p.order_id, p.secret); order.current = p.order_id; setPaying(product.id, p.order_id)
    const el = kit.current, open = window.open
    const give = (url: string) => { tab.location.href = url; return tab }
    if (!el?.open) give(p.checkout_url)
    else {
      el.src = p.checkout_url
      window.open = ((url: string) => give(url)) as typeof window.open
      try { el.open() } finally { window.open = open }
    }
    opened.current = tab; setStep('open')
    if (!el?.open) location.hash = `order-${p.order_id}`
  }
  const pay = async () => {
    setMessage(''); refused.current = false
    // The moon fills the new window during the click, and stays until Shopify's page appears in that same window.
    setStep('loading')
    const tab = inApp() ? null : window.open('', WINDOW, features())
    if (tab && tab !== window) moonIn(tab, t.opening); else moonHere(true)
    const made = preparedPage(key)
    if (made && tab && tab !== window) return show(made, tab)
    try {
      const p = await preparePage(key, product, country())
      if (tab && tab !== window) return show(p, tab)
      saveOrder(p.order_id, p.secret); order.current = p.order_id; setPaying(product.id, p.order_id); location.assign(p.checkout_url)
    } catch (e) { if (tab !== window) tab?.close(); moonHere(false); setStep('idle'); setMessage((t.errors as Record<string, string>)[errorCode(e)] ?? t.errors.server) }
  }
  return (
    <div className="pay">
      <button ref={button} className="btn" disabled={step !== 'idle'} aria-busy={step !== 'idle'} onClick={pay}>{step === 'idle' ? (message ? t.again : t.shopify) : t[step]}</button>
      <p role="alert" className="error">{message}</p>
      <shopify-checkout ref={kit} target={WINDOW} telemetry="false" log-level="none">
        <div slot="overlay" className="pay-over"><p>{t.inWindow}</p><button className="btn" onClick={() => kit.current?.focus()}>{t.toWindow}</button></div>
      </shopify-checkout>
    </div>
  )
}

/** Shopify replaces PayPal for every product it can really charge for; until then PayPal keeps the shop open. */
function Payment({ product, focus }: { product: Product; focus: boolean }) {
  const t = useT().checkout, { account } = useAuth()
  const [shopify, setShopify] = useState<boolean | null>(null)
  const [email, setEmail] = useStoredState('shefae.checkout.email', '', 'session')
  const [bad, setBad] = useState(false)
  useEffect(() => { if (account) setEmail((e) => e || account.email) }, [account])
  useEffect(() => {
    let live = true
    setShopify(null)
    callStore<{ ready: string[] }>('shopify-checkout').then((s) => s.ready.includes(product.id), () => false).then((x) => { if (live) setShopify(x) })
    return () => { live = false }
  }, [product.id])
  if (shopify === null) return <p role="status" className="loading">{t.loading}</p>
  if (shopify) return <ShopifyPay product={product} focus={focus} />
  return (
    <>
      <div className="field"><label htmlFor="pay-email">{t.email}</label>
        <input id="pay-email" type="email" dir="ltr" autoComplete="email" maxLength={254} value={email} aria-invalid={bad} aria-describedby="pay-email-hint" onChange={(e) => { setEmail(e.target.value); setBad(false) }} />
        <span id="pay-email-hint" className={bad ? 'error' : 'fine'}>{bad ? t.errors.email : t.emailHint}</span></div>
      <Pay product={product} email={email} onBadEmail={() => { setBad(true); document.getElementById('pay-email')?.focus() }} />
    </>
  )
}

export function Checkout({ param }: PageProps) {
  const all = useT(), t = all.checkout, { products, failed, retry } = useProducts(), { status } = useAuth()
  const product = products?.find((p) => p.id === param)
  const signed = useRef(false)
  if (status === 'out') signed.current = true // she arrived signed out, so a later payment form follows a sign-in
  const [accountFirst, setAccountFirst] = useState<boolean | null>(null)
  useEffect(() => { let live = true; instantSignUp().then((x) => { if (live) setAccountFirst(x) }); return () => { live = false } }, [])

  if (!products) return <PageHead tone="rose" title={t.title}><ProductsState failed={failed} retry={retry} /></PageHead>
  if (!product) return <PageHead tone="rose" title={t.title} lead={t.unknown}><Link className="btn" to="shop">{all.shop.visit}</Link></PageHead>
  // A test result is sold only after the test: without answers there is nothing to write.
  if (isDoor(product) && !testReady(readTest(product.id), product.id)) return <PageHead tone="rose" title={product.name} lead={all.tests.infoLead}><Link className="btn" to={`test-${product.id}`}>{all.tests.start}</Link></PageHead>
  const door = isDoor(product) ? all.tests.items[product.id as keyof typeof all.tests.items] : null
  const asked = question.of(product.id)
  const needs = door?.includes ?? (all.reading.needs as Record<string, readonly string[]>)[product.id]
  return (
    <section className="page-head rose"><div className="wrap checkout">
      <div className="summary">
        <span className={`arch ${product.id}`}><ArchArt id={artFor(product.id)} /></span>
        <div><h1>{product.name}</h1><p>{product.description}</p>
          {needs && <><h2>{door ? all.tests.includes : t.after}</h2><ul className="ticks">{needs.map((n) => <li key={n}>{n}</li>)}</ul></>}{door && <p className="fine">{all.tests.auto}</p>}{product.automatic && <p className="fine">{t.howWritten}</p>}{!door && product.kind === 'reading' && <p className="fine">{t.delivery}</p>}
          {asked && <div className="asked"><h2>{all.moods.question}</h2><p className="ask-q">{asked}</p><p className="fine">{all.moods.kept}</p></div>}</div>
      </div>
      <div className="birth">
        <div className="total"><span>{t.total}</span><strong><Price amount={product.price} currency={product.currency} /></strong><span className="fine">{all.shop.once}</span></div>
        {status === 'loading' || (status === 'out' && accountFirst === null) ? <p role="status" className="loading">{t.loading}</p>
          : status === 'out' && accountFirst ? <AuthForms buying /> : <Payment product={product} focus={signed.current && status === 'in'} />}
        <p className="fine">{all.policies.before} <Link to="policies-privacy">{all.policies.read}</Link>.</p>
        <p className="fine">{t.secure} {status === 'out' && accountFirst === false && <>{t.guest} <Link to="account">{t.signIn}</Link></>}</p>
        <ul className="pay-logos" aria-label={t.methods}>{PAY_LOGOS.map(([file, name]) => <li key={file}><img src={`/pay/${file}.svg`} width="38" height="24" alt={name} /></li>)}</ul>
      </div>
    </div></section>
  )
}
