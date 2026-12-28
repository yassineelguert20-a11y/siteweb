import { useEffect, useState, type AnchorHTMLAttributes } from 'react'

/** Hash routes, e.g. #chart, #checkout-chart, #love-compatibility. */
export const pages = ['home', 'chart', 'love', 'energy', 'journal', 'contact', 'shop', 'test', 'checkout', 'order', 'account', 'review', 'admin', 'policies'] as const
export type Page = (typeof pages)[number]
export interface Route { page: Page; param: string }

function parse(): Route {
  const [name, ...rest] = location.hash.slice(1).split('-')
  if (name === 'membership' || name === 'readings') return { page: 'shop', param: '' } // old links
  const page = pages.find((p) => p === name) ?? 'home'
  return { page, param: rest.join('-') }
}

export function useRoute() {
  const [route, setRoute] = useState(parse)
  useEffect(() => {
    const on = () => setRoute(parse())
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return route
}

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={`#${to}`} {...rest} />
}
