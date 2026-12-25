import { useT } from '../i18n'

export function Price({ amount, currency }: { amount: number; currency: string }) {
  const { dollars } = useT().shop
  const n = Number(amount)
  return <>{currency === 'USD' ? dollars(n) : `${n} ${currency}`}</>
}
