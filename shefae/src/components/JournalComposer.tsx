import { useId, useState } from 'react'
import { useT } from '../i18n'
import { Link } from '../router'
import { newEntry, useJournal } from '../services/journal'
import { useStoredState } from '../services/storage'

export function JournalComposer({ prompt = '', draftKey, linkToJournal = true }: { prompt?: string; draftKey: string; linkToJournal?: boolean }) {
  const t = useT().journal
  const id = useId()
  const { insert, inCloud, persisted, load } = useJournal()
  const [text, setText] = useStoredState(`shefae.draft.${draftKey}`, '', 'session')
  const [status, setStatus] = useState<'' | 'saving' | 'saved' | 'empty' | 'failed'>('')
  return (
    <form className="composer" onSubmit={async (e) => {
      e.preventDefault()
      if (!text.trim()) return setStatus('empty')
      setStatus('saving')
      const ok = await insert(newEntry(prompt || t.free, text.trim()))
      if (ok) setText('')
      setStatus(ok ? 'saved' : 'failed')
    }}>
      <label htmlFor={id}>{t.label}</label>
      <textarea id={id} rows={5} maxLength={20000} disabled={status === 'saving'} value={text} placeholder={t.placeholder} onChange={(e) => { setText(e.target.value); setStatus('') }} />
      <div className="row">
        <button className="btn" disabled={status === 'saving' || load === 'loading'}>{t.save}</button>
        <span role="status">{status === 'empty' ? t.needText : status === 'failed' ? t.failed : status === 'saved' && (inCloud ? t.savedCloud : persisted ? t.saved : t.blocked)}
          {status === 'saved' && linkToJournal && <> <Link to="journal">{t.open}</Link></>}</span>
      </div>
    </form>
  )
}
