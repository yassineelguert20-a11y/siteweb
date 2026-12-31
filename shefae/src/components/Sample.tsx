import { useT } from '../i18n'
import type { MoodId } from '../i18n/ar/moods'

/** An invented example of a reading, always labelled as one. */
export function Sample({ id }: { id: MoodId }) {
  const m = useT().moods, s = m.items[id].sample
  return <figure className="sample"><figcaption>{m.sample}</figcaption><p className="sample-ask"><span>{m.wrote}:</span> «{s.wrote}»</p><blockquote><span className="sr">{m.reply}: </span>{s.reply}</blockquote><p className="fine">{m.sampleNote}</p></figure>
}
