/**
 * Journal. Signed out: this browser only. Signed in: the journal_entries table, protected by RLS.
 * Entries written before signing in move to the account only when the person asks.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { supabase } from './supabase'
import { useStoredState } from './storage'

export interface JournalEntry { id: string; at: number; prompt: string; text: string }
const row = (e: JournalEntry) => ({ id: e.id, prompt: e.prompt, body: e.text, written_at: new Date(e.at).toISOString() })
const newest = (list: JournalEntry[]) => [...list].sort((a, b) => b.at - a.at)
const PAGE = 500

async function fetchAll(): Promise<JournalEntry[] | null> {
  const all: JournalEntry[] = []
  for (;;) {
    const { data, error } = await supabase!.from('journal_entries').select('id, prompt, body, written_at')
      .order('written_at', { ascending: false }).order('id').range(all.length, all.length + PAGE - 1)
    if (error) return null
    all.push(...data.map((d) => ({ id: d.id, prompt: d.prompt, text: d.body, at: Date.parse(d.written_at) })))
    if (data.length < PAGE) return all
  }
}

function useJournalStore() {
  const { account, status } = useAuth()
  const [local, setLocal, persisted] = useStoredState<JournalEntry[]>('shefae.journal', [])
  const [cloud, setCloud] = useState<JournalEntry[]>([])
  const [load, setLoad] = useState<'loading' | 'ready' | 'failed'>('loading')
  const id = account?.id

  const reload = useCallback(async () => {
    setLoad('loading')
    const list = await fetchAll()
    if (list) setCloud(list)
    setLoad(list ? 'ready' : 'failed')
  }, [])
  useEffect(() => { setCloud([]); if (id) reload() }, [id, reload])

  const inCloud = status === 'in'
  /** Each change answers true once it is really saved. */
  return {
    entries: inCloud ? cloud : local, inCloud, persisted: inCloud || persisted, reload,
    load: status === 'loading' ? 'loading' as const : inCloud ? load : 'ready' as const,
    waiting: inCloud ? local.length : 0,
    async insert(entry: JournalEntry) {
      if (!inCloud) { setLocal((e) => newest([...e, entry])); return true }
      const { error } = await supabase!.from('journal_entries').insert(row(entry))
      if (!error) setCloud((e) => newest([...e, entry]))
      return !error
    },
    async update(entryId: string, text: string) {
      const change = (e: JournalEntry[]) => e.map((x) => (x.id === entryId ? { ...x, text } : x))
      if (!inCloud) { setLocal(change); return true }
      const { data, error } = await supabase!.from('journal_entries').update({ body: text }).eq('id', entryId).select('id')
      const ok = !error && data.length === 1
      if (ok) setCloud(change)
      return ok
    },
    async remove(entryId: string) {
      const change = (e: JournalEntry[]) => e.filter((x) => x.id !== entryId)
      if (!inCloud) { setLocal(change); return true }
      const { error } = await supabase!.from('journal_entries').delete().eq('id', entryId)
      if (!error) setCloud(change)
      return !error
    },
    async moveToAccount() {
      // Fixed ids first, so a retry after a lost reply cannot create copies.
      const ready = local.map((e) => (/^[0-9a-f-]{36}$/.test(e.id) ? e : { ...e, id: crypto.randomUUID() }))
      setLocal(ready)
      const { error } = await supabase!.from('journal_entries').upsert(ready.map(row), { onConflict: 'id', ignoreDuplicates: true })
      if (error) return false
      const list = await fetchAll()
      if (!list || !ready.every((e) => list.some((x) => x.id === e.id))) return false
      setCloud(list); setLoad('ready'); setLocal([])
      return true
    },
  }
}

export const newEntry = (prompt: string, text: string): JournalEntry => ({ id: crypto.randomUUID(), at: Date.now(), prompt, text })

const Context = createContext<ReturnType<typeof useJournalStore> | null>(null)
export const useJournal = () => useContext(Context)!
export function JournalProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useJournalStore()}>{children}</Context.Provider>
}
