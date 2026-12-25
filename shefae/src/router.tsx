import { useEffect, useState, type AnchorHTMLAttributes } from 'react'

/** Hash routes, e.g. #chart, #article-attachment, #readings-career. */
export const pages = ['home', 'chart', 'love', 'energy', 'awareness', 'readings', 'membership', 'journal', 'contact', 'shop', 'account', 'article'] as const
export type Page = (typeof pages)[number]
export interface Route { page: Page; param: string }

function parse(): Route {
  const [name, ...rest] = location.hash.slice(1).split('-')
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
