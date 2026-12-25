import { useState } from 'react'
import { useFormat, useT } from '../i18n'
import { useJournal, type JournalEntry } from '../services/journal'
import { JournalComposer } from '../components/JournalComposer'
import { PageHead } from '../components/PageHead'

export function JournalPage() {
  const t = useT().journal, f = useFormat(), { entries, update, remove, restore, persisted } = useJournal()
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(null)
  const [removed, setRemoved] = useState<JournalEntry | null>(null)
  return (
    <>
      <PageHead tone="lavender" title={t.title} lead={t.lead} />
      <section className="band"><div className="wrap split">
        <div><JournalComposer draftKey="journal" linkToJournal={false} /><p className="fine">{persisted ? t.privacy : t.blocked}</p></div>
        <div>
          <h2>{t.entries}</h2>
          <p role="status" className="undo">{removed && <>{t.removed} <button className="text-btn" onClick={() => { restore(removed); setRemoved(null) }}>{t.undo}</button></>}</p>
          {!entries.length && <p>{t.empty}</p>}
          <ul className="entries">{entries.map((e) => (
            <li key={e.id}>
              <time dateTime={new Date(e.at).toISOString()}>{f.full(e.at)}</time><h3>{e.prompt}</h3>
              {editing?.id === e.id ? (
                <form onSubmit={(ev) => { ev.preventDefault(); if (editing.text.trim()) { update(e.id, editing.text.trim()); setEditing(null) } }}>
                  <textarea id={`edit-${e.id}`} aria-label={t.edit} rows={5} autoFocus value={editing.text} onChange={(ev) => setEditing({ id: e.id, text: ev.target.value })} />
                  <div className="row"><button className="text-btn">{t.done}</button><button type="button" className="text-btn" onClick={() => setEditing(null)}>{t.cancel}</button></div>
                </form>
              ) : (<>
                <p>{e.text}</p>
                <div className="row"><button className="text-btn" onClick={() => setEditing({ id: e.id, text: e.text })}>{t.edit}</button><button className="text-btn" onClick={() => { remove(e.id); setRemoved(e) }}>{t.remove}</button></div>
              </>)}
            </li>
          ))}</ul>
        </div>
      </div></section>
    </>
  )
}
