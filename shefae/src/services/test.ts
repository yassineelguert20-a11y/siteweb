/** The visitor's test, kept in this browser until the result is paid for and written. */
import type { tests } from '../i18n/ar/tests'
import { callStore, errorCode, orderKeys } from './store'

export type TestId = keyof typeof tests.items
export interface TestState { name: string; date: string; time: string; timeUnknown: boolean; zone: string; city: string; partnerDate: string; answers: (number | null)[]; step: number; /** Her one question, optional: sent after the result is written. */ question: string }
export const COUNT = 6
export const emptyTest: TestState = { name: '', date: '', time: '', timeUnknown: false, zone: '', city: '', partnerDate: '', answers: Array(COUNT).fill(null), step: 0, question: '' }
export const testKey = (id: string) => `shefae.test.${id}`

/** Country of birth → time zone. Countries with several zones are left to "other". */
export const countries: [string, string][] = [
  ['السعودية', 'Asia/Riyadh'], ['الإمارات', 'Asia/Dubai'], ['الكويت', 'Asia/Kuwait'], ['قطر', 'Asia/Qatar'], ['البحرين', 'Asia/Bahrain'], ['عُمان', 'Asia/Muscat'], ['اليمن', 'Asia/Aden'],
  ['العراق', 'Asia/Baghdad'], ['الأردن', 'Asia/Amman'], ['سوريا', 'Asia/Damascus'], ['لبنان', 'Asia/Beirut'], ['فلسطين', 'Asia/Hebron'], ['مصر', 'Africa/Cairo'], ['السودان', 'Africa/Khartoum'], ['ليبيا', 'Africa/Tripoli'],
  ['تونس', 'Africa/Tunis'], ['الجزائر', 'Africa/Algiers'], ['المغرب', 'Africa/Casablanca'], ['موريتانيا', 'Africa/Nouakchott'], ['الصومال', 'Africa/Mogadishu'], ['جيبوتي', 'Africa/Djibouti'], ['جزر القمر', 'Indian/Comoro'],
  ['تركيا', 'Europe/Istanbul'], ['فرنسا', 'Europe/Paris'], ['ألمانيا', 'Europe/Berlin'], ['بريطانيا', 'Europe/London'], ['إسبانيا', 'Europe/Madrid'], ['إيطاليا', 'Europe/Rome'], ['هولندا', 'Europe/Amsterdam'], ['بلجيكا', 'Europe/Brussels'], ['السويد', 'Europe/Stockholm'],
]
export const OTHER = 'other'

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
export const dateOk = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= '1900-01-01' && d <= today()
export const infoReady = (s: TestState, id: string) => !!s.name.trim() && dateOk(s.date) && (!!s.time || s.timeUnknown) && !!s.zone && (id !== 'self_marriage' || dateOk(s.partnerDate))
export const testReady = (s: TestState, id: string) => infoReady(s, id) && s.answers.length === COUNT && s.answers.every((a) => a !== null)

export function readTest(id: string): TestState {
  try { return { ...emptyTest, ...JSON.parse(localStorage.getItem(testKey(id)) ?? '{}') } } catch { return emptyTest }
}
/** Sends the test of a paid order. The server writes the result. */
export async function sendTest(orderId: string, id: string, s: TestState) {
  const country = countries.find(([, z]) => z === s.zone)?.[0]
  await callStore('store-order', {
    action: 'details', ...orderKeys(orderId), customer_name: s.name, birth_date: s.date, birth_time: s.time, time_unknown: s.timeUnknown,
    zone: s.zone === OTHER ? '' : s.zone, birth_place: [s.city.trim(), country].filter(Boolean).join('، '), partner_date: id === 'self_marriage' ? s.partnerDate : '', answers: s.answers,
  })
  const question = (s.question ?? '').trim()
  const asked = question.length < 5 || await callStore('reading-question', { action: 'ask', ...orderKeys(orderId), text: question }).then(() => true, (e) => errorCode(e) === 'already_sent')
  // A question that did not arrive stays here, ready in the box under the result.
  try { if (asked) localStorage.removeItem(testKey(id)); else localStorage.setItem(testKey(id), JSON.stringify({ ...emptyTest, question })) } catch { /* nothing was kept */ }
}
