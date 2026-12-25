import { createContext, useContext, type ReactNode } from 'react'
import { useStoredState } from './storage'

export interface JournalEntry { id: string; at: number; prompt: string; text: string }

function useJournalStore() {
  const [entries, setEntries, persisted] = useStoredState<JournalEntry[]>('shefae.journal', [])
  return {
    entries, persisted,
    add: (prompt: string, text: string) => {
      const at = Date.now()
      setEntries((e) => [{ id: `${at}-${e.length}`, at, prompt, text }, ...e])
    },
    update: (id: string, text: string) => setEntries((e) => e.map((x) => (x.id === id ? { ...x, text } : x))),
    remove: (id: string) => setEntries((e) => e.filter((x) => x.id !== id)),
    restore: (entry: JournalEntry) => setEntries((e) => [...e, entry].sort((a, b) => b.at - a.at)),
  }
}

const Context = createContext<ReturnType<typeof useJournalStore> | null>(null)
export const useJournal = () => useContext(Context)!
export function JournalProvider({ children }: { children: ReactNode }) {
  return <Context.Provider value={useJournalStore()}>{children}</Context.Provider>
}
