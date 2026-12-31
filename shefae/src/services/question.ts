/** The question she wrote on the home page. It stays in this browser until she sends her order's details, or signs out. */
const KEY = 'shefae.question'
let memory: { product: string; text: string } | null = null
export const question = {
  get(): { product: string; text: string } | null { try { const q = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return typeof q?.text === 'string' && typeof q.product === 'string' ? q : memory } catch { return memory } },
  /** Her question, if she wrote it for this reading. */
  of(product: string) { const q = this.get(); return q?.product === product ? q.text : '' },
  set(product: string, text: string) { memory = { product, text }; try { localStorage.setItem(KEY, JSON.stringify(memory)) } catch { /* kept for this visit */ } },
  clear() { memory = null; try { localStorage.removeItem(KEY) } catch { /* nothing was kept */ } },
}
