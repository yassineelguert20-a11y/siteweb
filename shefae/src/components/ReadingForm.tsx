import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { useAuth } from '../services/auth'
import { loadProfile } from '../services/profile'
import { question } from '../services/question'
import { callStore, errorCode, orderKeys } from '../services/store'
import { useStoredState } from '../services/storage'
import { supabase } from '../services/supabase'

/** What each service asks for. The server checks the same list in supabase/functions/store-order. */
const forms: Record<string, { birth?: boolean; photo?: boolean; fields: { id: string; long?: boolean; optional?: boolean }[] }> = {
  chart: { birth: true, fields: [{ id: 'questions', long: true, optional: true }] },
  partner: { fields: [{ id: 'mother_name' }, { id: 'partner_name' }, { id: 'partner_mother_name' }, { id: 'situation', long: true }] },
  palm: { photo: true, fields: [{ id: 'questions', long: true, optional: true }] },
  energy: { fields: [{ id: 'feeling', long: true }] },
  dreams: { fields: [{ id: 'dream', long: true }, { id: 'feeling', long: true, optional: true }] },
}
const types = ['image/jpeg', 'image/png', 'image/webp']
const blank = { customer_name: '', birth_date: '', birth_time: '', birth_place: '', time_unknown: false, details: {} as Record<string, string> }

/** The question she wrote on the home page is already in its place. */
const first = (id: string, items: object) => { const field = (items as Record<string, { field: string }>)[id]?.field, text = question.of(id); return field && text ? { ...blank, details: { [field]: text } } : blank }

export function ReadingForm({ orderId, productId, automatic, done }: { orderId: string; productId: string; automatic?: boolean; done: () => void }) {
  const all = useT(), t = all.reading, c = all.chart, form = forms[productId], { account } = useAuth()
  const [v, setV] = useStoredState(`shefae.reading.${orderId}`, first(productId, all.moods.items), 'session')
  const [photos, setPhotos] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (account) loadProfile(account.id).then((p) => { if (p) setV((now) => (now.customer_name || now.birth_date ? now : { ...now, customer_name: p.name, birth_date: p.date, birth_time: p.time, birth_place: p.place, time_unknown: p.timeUnknown })) })
  }, [account])
  if (!form) return <p>{t.contactUs}</p>

  const set = (p: Partial<typeof blank>) => { setV({ ...v, ...p }); setError('') }
  const send = async () => {
    const missing = !v.customer_name.trim() || form.fields.some((f) => !f.optional && !v.details[f.id]?.trim()) ||
      (form.birth && (!v.birth_date || !v.birth_place.trim() || (!v.birth_time && !v.time_unknown)))
    if (missing) return setError(t.errors.incomplete)
    if (form.photo && !photos.length) return setError(t.errors.photo)
    setBusy(true); setError('')
    try {
      const paths: string[] = []
      for (const file of photos) {
        const slot = await callStore<{ path: string; token: string }>('store-order', { action: 'photo', ...orderKeys(orderId), type: file.type })
        const up = await supabase!.storage.from('store').uploadToSignedUrl(slot.path, slot.token, file, { contentType: file.type })
        if (up.error) throw up.error
        paths.push(slot.path)
      }
      await callStore('store-order', { action: 'details', ...orderKeys(orderId), ...v, photos: paths })
      setV(blank); if (question.of(productId)) question.clear()
      done()
    } catch (e) {
      const code = errorCode(e)
      if (code === 'already_sent') return done()
      setError((t.errors as Record<string, string>)[code] ?? t.errors.server)
    } finally { setBusy(false) }
  }
  const pick = (list: FileList | null) => {
    const files = [...(list ?? [])].slice(0, 4)
    if (files.some((f) => !types.includes(f.type) || f.size > 12e6)) { setPhotos([]); return setError(t.errors.photo_type) }
    setPhotos(files); setError('')
  }
  return (
    <form className="birth" noValidate onSubmit={(e) => { e.preventDefault(); send() }}>
      <div><h2>{t.title}</h2><p className="fine">{t.lead}</p></div>
      <div className="field"><label htmlFor="r-name">{t.name}</label><input id="r-name" type="text" autoComplete="name" maxLength={100} value={v.customer_name} onChange={(e) => set({ customer_name: e.target.value })} /></div>
      {form.birth && <>
        <div className="field date"><label htmlFor="r-date">{c.date}</label><input id="r-date" type="date" min="1900-01-01" value={v.birth_date} onChange={(e) => set({ birth_date: e.target.value })} /></div>
        <div className="field time"><label htmlFor="r-time">{c.time}</label><input id="r-time" type="time" disabled={v.time_unknown} value={v.time_unknown ? '' : v.birth_time} onChange={(e) => set({ birth_time: e.target.value })} /></div>
        <div className="check"><input id="r-unknown" type="checkbox" checked={v.time_unknown} onChange={(e) => set({ time_unknown: e.target.checked })} /><label htmlFor="r-unknown">{c.unknown}</label></div>
        <div className="field"><label htmlFor="r-place">{c.place}</label><input id="r-place" type="text" autoComplete="off" maxLength={120} placeholder={c.placePlaceholder} value={v.birth_place} onChange={(e) => set({ birth_place: e.target.value })} /></div>
      </>}
      {form.fields.map((f) => {
        const p = { id: `r-${f.id}`, value: v.details[f.id] ?? '', onChange: (e: { target: { value: string } }) => set({ details: { ...v.details, [f.id]: e.target.value } }) }
        const label = (t.fields as Record<string, string>)[f.id]
        return <div className="field" key={f.id}><label htmlFor={p.id}>{label}{f.optional && ` ${t.optional}`}</label>{f.long ? <textarea rows={5} maxLength={5000} {...p} /> : <input type="text" autoComplete="off" maxLength={200} {...p} />}</div>
      })}
      {form.photo && <div className="field"><label htmlFor="r-photo">{t.photo}</label><input id="r-photo" type="file" accept={types.join(',')} multiple onChange={(e) => pick(e.target.files)} aria-describedby="r-photo-hint" /><span id="r-photo-hint" className="fine">{t.photoHint}</span></div>}
      <p role="alert" className="error">{error}</p>
      <div className="row"><button className="btn" disabled={busy}>{busy ? t.sending : t.send}</button></div>
      <p className="fine">{automatic ? t.privacyAuto : t.privacy}</p>
    </form>
  )
}
