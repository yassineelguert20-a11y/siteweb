/**
 * Arabic is the default and only shipped language.
 * To add English: create ./en/index.ts typed `Dictionary`, register it below, and add a switcher
 * that calls setLocale. Layout uses logical CSS properties, so dir="ltr" needs no other change.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ar } from './ar'

export type Dictionary = typeof ar
const locales = { ar: { dir: 'rtl', tag: 'ar-EG-u-nu-latn', dictionary: ar } } satisfies
  Record<string, { dir: 'rtl' | 'ltr'; tag: string; dictionary: Dictionary }>
export type Locale = keyof typeof locales

const Context = createContext<{ locale: Locale; setLocale: (l: Locale) => void }>({ locale: 'ar', setLocale: () => {} })

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('ar')
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = locales[locale].dir
  }, [locale])
  return <Context.Provider value={{ locale, setLocale }}>{children}</Context.Provider>
}

export const useT = () => locales[useContext(Context).locale].dictionary

export function useFormat() {
  const { tag } = locales[useContext(Context).locale]
  const f = (o: Intl.DateTimeFormatOptions) => (d: Date | number) => new Intl.DateTimeFormat(tag, o).format(d)
  return {
    day: f({ weekday: 'long', day: 'numeric', month: 'long' }),
    weekday: f({ weekday: 'long' }),
    dayMonth: f({ day: 'numeric', month: 'long' }),
    moment: f({ weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }),
    date: f({ day: 'numeric', month: 'long', year: 'numeric' }),
    full: f({ day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }),
  }
}
