import { useRef, useState } from 'react'
import { useT } from '../i18n'
import { canSend, sendMessage } from '../services/contact'
import { useStoredState } from '../services/storage'
import { PageHead } from '../components/PageHead'

type Key = 'name' | 'email' | 'message'

export function Contact() {
  const t = useT().contact
  const [draft, setDraft] = useStoredState('shefae.contact', { name: '', email: '', message: '' }, 'session')
  const [errors, setErrors] = useState<{ name?: string; email?: string; message?: string }>({})
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const form = useRef<HTMLFormElement>(null)
  const set = (k: Key, v: string) => { setDraft({ ...draft, [k]: v }); setErrors({ ...errors, [k]: undefined }); setState('idle') }
  const submit = async () => {
    const name = draft.name.trim(), email = (draft.email ?? '').trim(), message = draft.message.trim()
    const e = { name: name ? undefined : t.errors.name, email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : t.errors.email, message: message ? undefined : t.errors.message }
    setErrors(e)
    const bad = (['name', 'email', 'message'] as const).find((k) => e[k])
    if (bad) return form.current?.querySelector<HTMLElement>(`#contact-${bad}`)?.focus()
    setState('sending')
    const ok = await sendMessage(name, email, message)
    if (ok) setDraft({ name: '', email: '', message: '' })
    setState(ok ? 'sent' : 'failed')
  }
  const props = (k: Key) => ({
    id: `contact-${k}`, value: draft[k] ?? '', disabled: state === 'sending', 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `contact-${k}-error` : undefined,
  })
  const error = (k: Key) => errors[k] && <p className="error" id={`contact-${k}-error`}>{errors[k]}</p>
  return (
    <PageHead tone="rose" title={t.title} lead={t.lead}>
      {!canSend ? <p className="notice">{t.off}</p> : <form ref={form} className="birth" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
        <div className="field"><label htmlFor="contact-name">{t.name}</label>
          <input {...props('name')} type="text" autoComplete="name" maxLength={100} onChange={(e) => set('name', e.target.value)} />{error('name')}</div>
        <div className="field"><label htmlFor="contact-email">{t.email}</label>
          <input {...props('email')} type="email" dir="ltr" autoComplete="email" maxLength={254} onChange={(e) => set('email', e.target.value)} />{error('email')}</div>
        <div className="field"><label htmlFor="contact-message">{t.message}</label>
          <textarea {...props('message')} rows={7} maxLength={5000} onChange={(e) => set('message', e.target.value)} />{error('message')}</div>
        <div className="row"><button className="btn" disabled={state === 'sending'}>{state === 'sending' ? t.sending : t.send}</button></div>
        <p role="status" className={state === 'failed' ? 'error' : ''}>{state === 'sent' ? t.sent : state === 'failed' ? t.failed : ''}</p>
        <p className="fine">{t.note}</p>
      </form>}
    </PageHead>
  )
}
