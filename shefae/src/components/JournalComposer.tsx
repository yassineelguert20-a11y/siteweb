import { useId, useState } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import { useJournal } from '../services/journal'
import { useStoredState } from '../services/storage'

export function JournalComposer({ prompt = '', draftKey, linkToJournal = true }: { prompt?: string; draftKey: string; linkToJournal?: boolean }) {
  const t = useT().journal
  const id = useId()
  const { add, persisted } = useJournal()
  const [text, setText] = useStoredState(`shefae.draft.${draftKey}`, '', 'session')
  const [status, setStatus] = useState<'' | 'saved' | 'empty'>('')
  return (
    <form className="composer" onSubmit={(e) => {
      e.preventDefault()
      if (!text.trim()) return setStatus('empty')
      add(prompt || t.free, text.trim()); setText(''); setStatus('saved')
    }}>
      <label htmlFor={id}>{t.label}</label>
      <textarea id={id} rows={5} value={text} placeholder={t.placeholder} onChange={(e) => { setText(e.target.value); setStatus('') }} />
      <div className="row">
        <button className="btn">{t.save}</button>
        <span role="status">{status === 'empty' ? t.needText : status === 'saved' && (persisted ? t.saved : t.blocked)}
          {status === 'saved' && linkToJournal && <> <Link to="journal">{t.open}</Link></>}</span>
      </div>
    </form>
  )
}
