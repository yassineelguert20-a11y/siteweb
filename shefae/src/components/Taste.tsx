import { useT } from '../i18n'
import type { TestId } from '../services/test'

/** Titles of what she will read, with the text itself closed. */
export const Locked = ({ title, items }: { title: string; items: string[] }) => (
  <div className="taste">
    <h3>{title}</h3>
    <ul>{items.map((x, i) => <li key={x}><svg viewBox="0 0 16 18" width="14" height="16" aria-hidden="true"><path d="M4 8V5.5a4 4 0 0 1 8 0V8" /><rect x="2" y="8" width="12" height="9" rx="2.5" /></svg><span>{x}</span><i aria-hidden="true" style={{ width: `${[86, 64, 78, 70, 58][i % 5]}%` }} /></li>)}</ul>
  </div>
)

/** What the paid result holds, shown closed when the test ends. */
export function Taste({ id }: { id: TestId }) {
  const t = useT().tests
  return <Locked title={t.closed} items={t.items[id].includes} />
}
