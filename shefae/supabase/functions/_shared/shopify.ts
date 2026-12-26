/**
 * Shopify Storefront API. SHE FAE's services are the variants of one Shopify product;
 * the variant of service "chart" has the SKU "SHEFAE-chart" and the same price as the products table.
 */
import { env } from './core.ts'

export const shop = (env('SHOPIFY_STORE_DOMAIN') || '4ca51c-2.myshopify.com').replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase()
export const HANDLE = env('SHOPIFY_PRODUCT_HANDLE') || 'she-fae'
export const sku = (product: string) => `SHEFAE-${product}`
/** Without the webhook secret a payment could never be confirmed, so checkout stays closed. */
export const shopifySet = () => !!(shop && env('SHOPIFY_STOREFRONT_TOKEN') && env('SHOPIFY_WEBHOOK_SECRET'))
const endpoint = `${env('SHOPIFY_TEST_BASE') || `https://${shop}`}/api/2026-07/graphql.json`

// deno-lint-ignore no-explicit-any
export async function storefront(query: string, variables: object = {}): Promise<any> {
  const res = await fetch(endpoint, {
    method: 'POST', body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(15_000),
    headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': env('SHOPIFY_STOREFRONT_TOKEN') },
  })
  const body = await res.json().catch(() => ({}))
  if (!res.ok || body.errors) throw new Error(`shopify ${res.status} ${JSON.stringify(body.errors ?? '').slice(0, 200)}`)
  return body.data
}

export interface Variant { id: string; sku: string; availableForSale: boolean; price: { amount: string; currencyCode: string } }
let kept: { list: Variant[]; until: number } | null = null
/** Remembered for a minute, so the pay button answers faster. Shopify always charges its own current price. */
export async function variants(): Promise<Variant[]> {
  if (kept && Date.now() < kept.until) return kept.list
  const d = await storefront('query($h: String!) { product(handle: $h) { variants(first: 50) { nodes { id sku availableForSale price { amount currencyCode } } } } }', { h: HANDLE })
  const list: Variant[] = d.product?.variants.nodes ?? []
  if (list.length) kept = { list, until: Date.now() + 60_000 }
  return list
}
/** The variant to sell, only when Shopify asks exactly the price shown on SHE FAE. */
export const matching = (list: Variant[], p: { id: string; price: number | string; currency: string }) =>
  list.find((v) => v.sku === sku(p.id) && v.availableForSale && Number(v.price.amount).toFixed(2) === Number(p.price).toFixed(2) && v.price.currencyCode === p.currency)
