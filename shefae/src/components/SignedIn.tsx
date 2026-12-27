import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import { SIGNED_IN } from '../services/auth'
import { unfinished } from '../services/store'

/** Confirms a successful sign-in, and leads back to a payment she had started. */
export function SignedIn({ page }: { page: string }) {
  const t = useT().account
  const [shown, setShown] = useState(0)
  useEffect(() => { const show = () => setShown((n) => n + 1); addEventListener(SIGNED_IN, show); return () => removeEventListener(SIGNED_IN, show) }, [])
  useEffect(() => { if (!shown) return; const hide = setTimeout(() => setShown(0), 9000); return () => clearTimeout(hide) }, [shown])
  const product = shown && page !== 'checkout' && page !== 'order' ? unfinished() : ''
  return (
    <div className="signed-in" role="status">{shown > 0 && <div key={shown}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg><p>{t.signedIn}</p>
      {product && <Link className="btn" to={`checkout-${product}`}>{t.finishPaying}</Link>}
      <button type="button" className="text-btn" onClick={() => setShown(0)}>{t.hide}</button></div>}</div>
  )
}
