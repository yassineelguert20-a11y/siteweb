import { useRef, useState, type ReactNode } from 'react'
import { useT } from '../i18n'
import type { BirthInput } from '../services/astrology'

type Field = 'name' | 'date' | 'time' | 'place'
interface Props { value: BirthInput; onChange: (v: BirthInput) => void; onSubmit: () => void; onSample: () => void; busy: boolean; failed: boolean }

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export function BirthForm({ value, onChange, onSubmit, onSample, busy, failed }: Props) {
  const t = useT().chart
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({})
  const form = useRef<HTMLFormElement>(null)
  const set = (patch: Partial<BirthInput>) => {
    onChange({ ...value, ...patch })
    const rest = { ...errors }; for (const k of Object.keys(patch)) delete rest[k as Field]
    if (patch.timeUnknown) delete rest.time
    setErrors(rest)
  }
  const submit = () => {
    const e: typeof errors = {}
    if (!value.name.trim()) e.name = t.errors.name
    if (!value.date) e.date = t.errors.date
    else if (value.date < '1900-01-01' || value.date > localToday()) e.date = t.errors.dateRange
    if (!value.time && !value.timeUnknown) e.time = t.errors.time
    if (!value.place.trim()) e.place = t.errors.place
    setErrors(e)
    const bad = (['name', 'date', 'time', 'place'] as const).find((k) => e[k])
    if (bad) form.current?.querySelector<HTMLInputElement>(`#birth-${bad}`)?.focus()
    else onSubmit()
  }
  const field = (k: Field, input: (p: { id: string; 'aria-invalid': boolean; 'aria-describedby'?: string }) => ReactNode) => (
    <div className={`field ${k}`}>
      <label htmlFor={`birth-${k}`}>{t[k]}</label>
      {input({ id: `birth-${k}`, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `err-${k}` : undefined })}
      {errors[k] && <p className="error" id={`err-${k}`}>{errors[k]}</p>}
    </div>
  )
  return (
    <form ref={form} className="birth" noValidate onSubmit={(e) => { e.preventDefault(); submit() }}>
      {field('name', (p) => <input {...p} type="text" autoComplete="given-name" maxLength={60} value={value.name} onChange={(e) => set({ name: e.target.value })} />)}
      {field('date', (p) => <input {...p} type="date" min="1900-01-01" max={localToday()} value={value.date} onChange={(e) => set({ date: e.target.value })} />)}
      {field('time', (p) => <input {...p} type="time" disabled={value.timeUnknown} value={value.timeUnknown ? '' : value.time} onChange={(e) => set({ time: e.target.value })} />)}
      <div className="check">
        <input id="birth-unknown" type="checkbox" checked={value.timeUnknown} onChange={(e) => set({ timeUnknown: e.target.checked })} />
        <label htmlFor="birth-unknown">{t.unknown}</label>
        {value.timeUnknown && <p>{t.unknownNote}</p>}
      </div>
      {field('place', (p) => <input {...p} type="text" autoComplete="off" maxLength={120} placeholder={t.placePlaceholder} value={value.place} onChange={(e) => set({ place: e.target.value })} />)}
      {failed && <p className="error" role="alert">{t.errors.service}</p>}
      <div className="row"><button className="btn" disabled={busy}>{busy ? t.loading : t.submit}</button><button type="button" className="btn quiet" onClick={onSample}>{t.sample}</button></div>
      <p className="fine">{t.privacy}</p>
    </form>
  )
}
