import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import type { BirthInput } from '../services/astrology'
import { googleOn, sendReset, setPassword, signIn, signInWithGoogle, signOut, signUp, useAuth } from '../services/auth'
import { emailLink, google, resetKey } from '../services/supabase'
import { loadProfile, saveProfile } from '../services/profile'
import { SavedMatch } from '../components/MatchResult'
import { OrderList } from '../components/OrderList'
import { ReviewLink } from './Review'
import { PageHead } from '../components/PageHead'

type Mode = 'in' | 'up' | 'reset'

function useSubmit() {
  const t = useT().account
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; bad: boolean }>({ text: '', bad: false })
  const run = (action: (data: FormData) => Promise<{ text: string; bad: boolean }>) => async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setBusy(true); setMessage({ text: '', bad: false })
    try { setMessage(await action(data)) } catch { setMessage({ text: t.errors.network, bad: true }) }
    setBusy(false)
  }
  return { busy, message, setMessage, run }
}
const Status = ({ m }: { m: { text: string; bad: boolean } }) => <p role="status" className={m.bad ? 'error' : ''}>{m.text}</p>
const Field = ({ id, label, hint, ...rest }: { id: string; label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) => (
  <div className="field"><label htmlFor={id}>{label}</label><input id={id} name={id} {...rest} aria-describedby={hint ? `${id}-hint` : undefined} />{hint && <span className="fine" id={`${id}-hint`}>{hint}</span>}</div>
)

function useErrorText() {
  const e = useT().account.errors as Record<string, string>
  return (code: string) => e[code] ?? e.unknown
}

function GoogleButton() {
  const t = useT().account, err = useErrorText()
  const [on, setOn] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(google.failed ? t.googleFailed : '')
  useEffect(() => { let live = true; googleOn().then((x) => { if (live) setOn(x) }); google.failed = false; return () => { live = false } }, [])
  useEffect(() => { const back = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false) }; addEventListener('pageshow', back); return () => removeEventListener('pageshow', back) }, [])
  if (!on) return null
  return (
    <div className="google">
      <button type="button" className="btn quiet" disabled={busy} onClick={async () => { setBusy(true); setError(''); const c = await signInWithGoogle(); if (c) { setBusy(false); setError(err(c)) } }}>
        <img src="/google.svg" width="20" height="20" alt="" />{busy ? t.busy : t.google}</button>
      <p role="status" className="error">{error}</p>
      <p className="or"><span>{t.or}</span></p>
    </div>
  )
}

/** Sign-in and sign-up. `buying` is the shorter form shown before a payment; `intro` is the same form with other words. */
export function AuthForms({ buying: paying, intro }: { buying?: boolean; intro?: { title: string; lead: string; next: string } }) {
  const buying = paying || !!intro
  const t = useT().account, err = useErrorText()
  const [mode, setMode] = useState<Mode>(buying ? 'up' : emailLink?.error ? 'reset' : 'in')
  const { busy, message, setMessage, run } = useSubmit()
  const first = useRef(true)
  useEffect(() => { if (first.current && emailLink?.error) setMessage({ text: err('otp_expired'), bad: true }); first.current = false }, [])
  const typed = useRef('')
  const go = (m: Mode) => { setMode(m); setMessage({ text: '', bad: false }) }
  const submit = run(async (d) => {
    const email = String(d.get('email')).trim(), password = String(d.get('password') ?? '')
    if (!/^\S+@\S+\.\S+$/.test(email)) return { text: t.errors.validation_failed, bad: true }
    if (mode === 'reset') { const c = await sendReset(email); return c ? { text: err(c), bad: true } : { text: t.resetSent, bad: false } }
    if (mode === 'in') { const c = await signIn(email, password); return { text: c && err(c), bad: !!c } }
    if (password.length < 8) return { text: t.errors.weak_password, bad: true }
    const r = await signUp(email, password, String(d.get('name') ?? '').trim())
    if (r.error === 'user_already_exists' || r.error === 'email_exists') {
      const c = await signIn(email, password)
      if (!c) return { text: '', bad: false }
      setMode('in')
      return { text: c === 'invalid_credentials' ? t.exists : err(c), bad: true }
    }
    return r.error ? { text: err(r.error), bad: true } : { text: r.confirm ? t.confirmSent : '', bad: false }
  })
  return (
    <form className={buying ? 'birth plainform' : 'birth'} key={mode} noValidate onSubmit={submit}>
      {buying && mode !== 'reset' ? <div><h2>{intro ? intro.title : mode === 'up' ? t.buyTitle : t.modes.in}</h2><p className="fine">{intro ? intro.lead : t.buyLead}</p></div> : <h2>{t.modes[mode]}</h2>}
      {mode !== 'reset' && <GoogleButton />}
      {mode === 'up' && !buying && <Field id="name" label={t.name} type="text" autoComplete="given-name" maxLength={100} />}
      <Field id="email" label={t.email} type="email" autoComplete="email" dir="ltr" defaultValue={typed.current} onChange={(e) => { typed.current = e.target.value }} required />
      {mode !== 'reset' && <Field id="password" label={t.password} type="password" dir="ltr" autoComplete={mode === 'up' ? 'new-password' : 'current-password'} hint={mode === 'up' ? t.passwordHint : undefined} required />}
      <div className="row"><button className="btn" disabled={busy}>{busy ? t.busy : buying && mode === 'up' ? (intro ? intro.next : t.buyNext) : t.modes[mode]}</button></div>
      <Status m={message} />
      <div className="row">
        {(['in', 'up', 'reset'] as const).filter((m) => m !== mode).map((m) => <button key={m} type="button" className="text-btn" onClick={() => go(m)}>{t.go[m]}</button>)}
      </div>
    </form>
  )
}

function NewPassword({ done }: { done: () => void }) {
  const t = useT().account, err = useErrorText()
  const { busy, message, run } = useSubmit()
  return (
    <form className="birth" noValidate onSubmit={run(async (d) => {
      const p = String(d.get('new-password'))
      if (p.length < 8) return { text: t.errors.weak_password, bad: true }
      const c = await setPassword(p)
      if (!c) done()
      return { text: c && err(c), bad: !!c }
    })}>
      <h2>{t.newPassword}</h2>
      <Field id="new-password" label={t.password} type="password" dir="ltr" autoComplete="new-password" hint={t.passwordHint} />
      <div className="row"><button className="btn" disabled={busy}>{t.savePassword}</button></div><Status m={message} />
    </form>
  )
}

function Profile({ id }: { id: string }) {
  const t = useT(), a = t.account, c = t.chart
  const [v, setV] = useState<BirthInput | null>(null)
  const [failed, setFailed] = useState(false)
  const { busy, message, setMessage, run } = useSubmit()
  const load = () => { setFailed(false); loadProfile(id).then((p) => (p ? setV(p) : setFailed(true))) }
  useEffect(load, [id])
  if (failed) return <p>{a.loadFailed} <button className="text-btn" onClick={load}>{t.journal.retry}</button></p>
  if (!v) return <p>{t.journal.loading}</p>
  const set = (p: Partial<BirthInput>) => { setV({ ...v, ...p }); setMessage({ text: '', bad: false }) }
  return (
    <form className="birth plainform" noValidate onSubmit={run(async () => {
      if (v.date && (v.date < '1900-01-01' || Date.parse(v.date) > Date.now())) return { text: c.errors.dateRange, bad: true }
      return (await saveProfile(id, v)) ? { text: a.saved, bad: false } : { text: a.errors.unknown, bad: true }
    })}>
      <Field id="p-name" label={c.name} type="text" autoComplete="given-name" maxLength={100} value={v.name} onChange={(e) => set({ name: e.target.value })} />
      <div className="field date"><label htmlFor="p-date">{c.date}</label><input id="p-date" type="date" min="1900-01-01" value={v.date} onChange={(e) => set({ date: e.target.value })} /></div>
      <div className="field time"><label htmlFor="p-time">{c.time}</label><input id="p-time" type="time" disabled={v.timeUnknown} value={v.timeUnknown ? '' : v.time} onChange={(e) => set({ time: e.target.value })} /></div>
      <div className="check"><input id="p-unknown" type="checkbox" checked={v.timeUnknown} onChange={(e) => set({ timeUnknown: e.target.checked })} /><label htmlFor="p-unknown">{c.unknown}</label></div>
      <Field id="p-place" label={c.place} type="text" autoComplete="off" maxLength={120} placeholder={c.placePlaceholder} value={v.place} onChange={(e) => set({ place: e.target.value })} />
      <div className="row"><button className="btn" disabled={busy}>{a.save}</button></div><Status m={message} />
      <p className="fine">{a.birthNote}</p>
    </form>
  )
}

export function AccountPage() {
  const t = useT(), a = t.account, { status, account, recovering, endRecovery } = useAuth()
  const head = (body: ReactNode, lead = a.lead) => <PageHead tone="lavender" title={a.title} lead={lead}>{body}</PageHead>
  if (status === 'off') return head(<p className="notice">{a.off}</p>)
  if (status === 'loading') return head(<p>{t.journal.loading}</p>)
  if (recovering && (account || resetKey)) return head(<NewPassword done={endRecovery} />, '')
  if (!account) return head(<AuthForms />)
  return (
    <>
      <section className="page-head lavender"><div className="wrap"><div><h1>{a.title}</h1><p className="lead"><bdi dir="ltr">{account.email}</bdi></p></div><button className="btn quiet" onClick={signOut}>{a.signOut}</button></div></section>
      <ReviewLink />
      <section className="band"><div className="wrap"><h2>{t.order.listTitle}</h2><OrderList /></div></section>
      <SavedMatch userId={account.id} />
      <section className="band sage"><div className="wrap split">
        <div><h2>{t.journal.title}</h2><p>{a.kept}</p><p><Link className="more" to="journal">{t.journal.open}</Link></p>
          <p className="fine gap">{a.deletion} <Link to="contact">{t.nav.contact}</Link></p></div>
        <div><h2>{a.profile}</h2><p>{a.profileLead}</p><Profile id={account.id} /></div>
      </div></section>
    </>
  )
}
