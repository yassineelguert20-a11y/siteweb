import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { callStore, orderKeys } from '../services/store'

interface View { question: string | null; answer: string | null }

/** Questions are no longer offered. Whoever asked one before still finds her answer under her result. */
export function AskOne({ orderId }: { orderId: string }) {
  const t = useT().tests.ask
  const [view, setView] = useState<View | null>(null)
  useEffect(() => { callStore<View>('reading-question', { action: 'view', ...orderKeys(orderId) }).then(setView, () => {}) }, [orderId])
  if (!view?.question || !view.answer) return null
  return (
    <section className="ask"><h3>{t.yours}</h3><p className="ask-q">{view.question}</p>
      <h3>{t.answer}</h3>{view.answer.split(/\n+/).filter((p) => p.trim()).map((p, i) => <p key={i}>{p}</p>)}
    </section>
  )
}
