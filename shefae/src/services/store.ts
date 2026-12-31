/**
 * Store. Products and prices are read from Supabase. Payments and orders go through the Edge Functions,
 * which decide everything: nothing here can mark an order as paid.
 */
import { useCallback, useEffect, useState } from 'react'
import { supabaseEnv } from '../config'
import { supabase } from './supabase'

export interface Product { id: string; name: string; description: string; price: number; currency: string; kind: 'reading' | 'download'; automatic?: boolean }
export type OrderStatus = 'created' | 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded'
export type ReadingStatus = 'awaiting_details' | 'pending' | 'in_progress' | 'completed'
export interface OrderView {
  order: { id: string; product_id: string; product_name: string; amount: number; currency: string; status: OrderStatus; provider?: 'paypal' | 'shopify'; mode: 'sandbox' | 'live'; email: string | null; created_at: string; paid_at: string | null; has_account: boolean }
  files: { id: string; title: string }[]
  reading: { status: ReadingStatus; automatic?: boolean; submitted_at: string | null; completed_at: string | null; reply?: string | null; has_file?: boolean } | null
}

// ── Products ──
/** The short readings behind the "Discover yourself" doors. They have their own section. */
export const isDoor = (p: { id: string }) => p.id.startsWith('self_')
/** The personal readings, love first. */
const FIRST = ['partner', 'chart', 'dreams', 'energy'], place = (id: string) => (FIRST.indexOf(id) + 1 || 99)
export const readingsOf = (all: Product[]) => all.filter((p) => !isDoor(p)).sort((a, b) => place(a.id) - place(b.id))
/** The reading that continues a finished test. */
export const readingAfter = (test: string): 'partner' | 'chart' => (test === 'self_love' || test === 'self_marriage' ? 'partner' : 'chart')

let cache: Promise<Product[]> | null = null
const loadProducts = () => (cache ??= (async () => {
  if (!supabase) throw new Error('store is not configured')
  const { data, error } = await supabase.from('products').select('id, name, description, price, currency, kind, automatic').order('sort')
  if (error) throw new Error(error.message)
  return data as Product[]
})().catch((e) => { cache = null; throw e }))

export function useProducts() {
  const [products, setProducts] = useState<Product[] | null>(null)
  const [failed, setFailed] = useState(false)
  const load = useCallback(() => { setFailed(false); loadProducts().then(setProducts, () => setFailed(true)) }, [])
  useEffect(load, [load])
  return { products, failed, retry: load }
}

// ── Edge Functions ──
export class StoreError extends Error { constructor(public code: string) { super(code) } }

export async function callStore<T>(fn: 'paypal-create-order' | 'paypal-capture-order' | 'store-order' | 'shopify-checkout' | 'reading-email' | 'admin' | 'reading-question', body?: object): Promise<T> {
  const headers: Record<string, string> = { apikey: supabaseEnv.key, 'Content-Type': 'application/json' }
  const session = (await supabase!.auth.getSession()).data.session
  if (session) headers.Authorization = `Bearer ${session.access_token}`
  let res: Response
  try { res = await fetch(`${supabaseEnv.url}/functions/v1/${fn}`, { method: body ? 'POST' : 'GET', headers, body: body && JSON.stringify(body), signal: fn === 'shopify-checkout' ? AbortSignal.timeout?.(30_000) : undefined }) } catch { throw new StoreError('network') }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new StoreError(typeof data.error === 'string' ? data.error : 'server')
  return data as T
}
export const errorCode = (e: unknown) => (e instanceof StoreError ? e.code : 'server')

// ── Order links: a guest reaches her order with a secret kept in this browser ──
const KEY = 'shefae.orders'
export function savedOrders(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return memory }
}
let memory: Record<string, string> = {}
export function saveOrder(id: string, secret: string) {
  memory = { ...savedOrders(), [id]: secret }
  try { localStorage.setItem(KEY, JSON.stringify(memory)); localStorage.setItem(WATCH, JSON.stringify([{ id, at: Date.now() }, ...watched().filter((w) => w.id !== id)].slice(0, 6))) } catch { /* kept in memory for this visit */ }
}
/** Orders started in this browser that are not finished yet, newest first. */
const WATCH = 'shefae.watch'
export function watched(): { id: string; at: number }[] {
  try {
    const list = localStorage.getItem(WATCH)
    if (list) return JSON.parse(list)
    const p = JSON.parse(localStorage.getItem(PENDING) ?? 'null') // an order from before this list existed
    if (!p) return []
    localStorage.setItem(WATCH, JSON.stringify([{ id: p.id, at: p.at }]))
    return [{ id: p.id, at: p.at }]
  } catch { return [] }
}
export function unwatch(id: string) { try { localStorage.setItem(WATCH, JSON.stringify(watched().filter((w) => w.id !== id))) } catch { /* nothing kept */ } }
/** Orders Shopify's window has just reported as paid. It only changes the waiting text: the server still decides. */
export const justPaid = new Set<string>()
/** The order being paid on Shopify's page, so a buyer who comes back to this browser is taken to it. */
const PENDING = 'shefae.paying'
export function setPaying(product: string, id: string) { try { localStorage.setItem(PENDING, JSON.stringify({ product, id, at: Date.now() })) } catch { /* only a convenience */ } }
export function getPaying(product: string): string {
  try { const p = JSON.parse(localStorage.getItem(PENDING) ?? '{}'); return p.product === product && Date.now() - p.at < 2 * 3600_000 ? p.id : '' } catch { return '' }
}
/** The product of a payment started in the last two hours and not finished. */
export function unfinished(): string {
  try { const p = JSON.parse(localStorage.getItem(PENDING) ?? '{}'); return typeof p.product === 'string' && Date.now() - p.at < 2 * 3600_000 ? p.product : '' } catch { return '' }
}
export function clearPaying(id: string) { usedPage(id); try { if (JSON.parse(localStorage.getItem(PENDING) ?? '{}').id === id) localStorage.removeItem(PENDING) } catch { /* nothing kept */ } }

// ── Shopify's payment page, made ready while she reads the checkout page, so that her click opens it at once ──
export interface Prepared { order_id: string; secret: string; checkout_url: string }
const READY = 'shefae.ready', FRESH = 30 * 60_000
type Kept = Prepared & { key: string; at: number }
let making: { key: string; page: Promise<Prepared> } | null = null
/** The page already made for this product, price and account, or null. Answers at once: a window may only be opened during the click itself. */
export function preparedPage(key: string): Prepared | null {
  try { const p = JSON.parse(sessionStorage.getItem(READY) ?? 'null') as Kept | null; return p?.key === key && Date.now() - p.at < FRESH ? p : null } catch { return null }
}
export function preparePage(key: string, product: Product, country?: string): Promise<Prepared> {
  const kept = preparedPage(key)
  if (kept) return Promise.resolve(kept)
  if (making?.key === key) return making.page
  const page = callStore<Prepared>('shopify-checkout', { product_id: product.id, seen_price: product.price, country }).then((p) => {
    try { sessionStorage.setItem(READY, JSON.stringify({ ...p, key, at: Date.now() })) } catch { /* made again next time */ }
    return p
  }).finally(() => { if (making?.page === page) making = null })
  making = { key, page }
  return page
}
/** A page that has been paid must not be opened again. */
export function usedPage(id: string) { try { if (JSON.parse(sessionStorage.getItem(READY) ?? 'null')?.order_id === id) sessionStorage.removeItem(READY) } catch { /* nothing kept */ } }
export const orderKeys = (id: string) => ({ order_id: id, secret: savedOrders()[id] ?? memory[id] })
export const orderLink = (id: string) => { const s = orderKeys(id).secret; return s ? `${location.origin}${location.pathname}#order-${id}.${s}` : '' }

// ── PayPal's own checkout script ──
export interface PayPalButtons { render: (el: HTMLElement) => Promise<void>; close: () => Promise<void> }
export interface PayPalSdk { Buttons: (options: object) => PayPalButtons }
let sdk: { src: string; ready: Promise<PayPalSdk> } | null = null
export function loadPayPal(clientId: string, currency: string): Promise<PayPalSdk> {
  const src = 'https://www.paypal.com/sdk/js?' + new URLSearchParams({ 'client-id': clientId, currency, intent: 'capture', components: 'buttons', locale: 'ar_EG', 'disable-funding': 'paylater,credit' })
  if (sdk?.src !== src) {
    const load = () => new Promise<PayPalSdk>((resolve, reject) => {
      const el = Object.assign(document.createElement('script'), { src, async: true })
      const fail = () => { el.remove(); reject(new StoreError('paypal_load')) }
      el.onload = () => { const p = (window as { paypal?: PayPalSdk }).paypal; if (p) resolve(p); else fail() }
      el.onerror = fail
      document.head.append(el)
    })
    // PayPal's script sometimes fails on a first visit, so try once more before showing an error.
    const ready = load().catch(() => new Promise((r) => setTimeout(r, 1200)).then(load))
    sdk = { src, ready }
    ready.catch(() => { if (sdk?.ready === ready) sdk = null })
  }
  return sdk!.ready
}
