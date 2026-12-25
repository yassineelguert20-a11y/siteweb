import { useState } from 'react'
import { useFormat, useT } from '../i18n'
import { Link } from '../router'
import { useAuth } from '../services/auth'
import { useJournal, type JournalEntry } from '../services/journal'
import { JournalComposer } from '../components/JournalComposer'
import { PageHead } from '../components/PageHead'

export function JournalPage() {
  const t = useT().journal, f = useFormat(), { status } = useAuth()
  const { entries, inCloud, load, waiting, insert, update, remove, reload, moveToAccount, persisted } = useJournal()
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [removed, setRemoved] = useState<JournalEntry | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const run = async (action: () => Promise<boolean>, done?: () => void) => {
    setBusy(true); setFailed(false)
    const ok = await action()
    setBusy(false); setFailed(!ok)
    if (ok) done?.()
  }
  return (
    <>
      <PageHead tone="lavender" title={t.title} lead={t.lead} />
      <section className="band"><div className="wrap split">
        <div>
          <JournalComposer draftKey="journal" linkToJournal={false} />
          <p className="fine">{inCloud ? t.privacyCloud : persisted ? t.privacy : t.blocked}</p>
          {status === 'out' && <p className="gap-s"><Link className="more" to="account">{t.signIn}</Link></p>}
          {waiting > 0 && <div className="notice move"><p>{t.waiting(waiting)}</p><button className="btn quiet" disabled={busy} onClick={() => run(moveToAccount)}>{t.move}</button></div>}
        </div>
        <div>
          <h2>{t.entries}</h2>
          <p role="status" className="undo">{failed ? <span className="error">{t.failed}</span> : removed && <>{t.removed} <button className="text-btn" disabled={busy} onClick={() => run(() => insert(removed), () => setRemoved(null))}>{t.undo}</button></>}</p>
          {load === 'loading' && <p>{t.loading}</p>}
          {load === 'failed' && <p>{t.loadFailed} <button className="text-btn" onClick={reload}>{t.retry}</button></p>}
          {load === 'ready' && !entries.length && <p>{t.empty}</p>}
          <ul className="entries">{entries.map((e) => (
            <li key={e.id}>
              <time dateTime={new Date(e.at).toISOString()}>{f.full(e.at)}</time><h3>{e.prompt}</h3>
              {editing?.id === e.id ? (
                <form onSubmit={(ev) => { ev.preventDefault(); if (editing.text.trim()) run(() => update(e.id, editing.text.trim()), () => setEditing(null)) }}>
                  <textarea id={`edit-${e.id}`} aria-label={t.edit} rows={5} maxLength={20000} autoFocus value={editing.text} onChange={(ev) => setEditing({ id: e.id, text: ev.target.value })} />
                  <div className="row"><button className="text-btn" disabled={busy}>{t.done}</button><button type="button" className="text-btn" onClick={() => setEditing(null)}>{t.cancel}</button></div>
                </form>
              ) : (<>
                <p>{e.text}</p>
                <div className="row"><button className="text-btn" onClick={() => setEditing({ id: e.id, text: e.text })}>{t.edit}</button><button className="text-btn" disabled={busy} onClick={() => run(() => remove(e.id), () => setRemoved(e))}>{t.remove}</button></div>
              </>)}
            </li>
          ))}</ul>
        </div>
      </div></section>
    </>
  )
}
