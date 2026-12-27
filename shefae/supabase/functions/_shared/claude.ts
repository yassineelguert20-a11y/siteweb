/** One question to Claude. The key stays in Supabase's secrets. */
import { env } from './core.ts'

export const autoReady = () => !!env('ANTHROPIC_API_KEY')
const base = env('ANTHROPIC_TEST_BASE') || 'https://api.anthropic.com'

export async function claude(system: string, user: string, max: number): Promise<string> {
  const res = await fetch(`${base}/v1/messages`, {
    method: 'POST', signal: AbortSignal.timeout(110_000),
    headers: { 'Content-Type': 'application/json', 'x-api-key': env('ANTHROPIC_API_KEY'), 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: env('READING_MODEL') || 'claude-sonnet-5-6', max_tokens: max, system, messages: [{ role: 'user', content: user }] }),
  })
  const d = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(`claude ${res.status} ${d.error?.type ?? ''}`)
  if (d.stop_reason !== 'end_turn') throw new Error(`claude stopped: ${d.stop_reason}`)
  return (d.content ?? []).filter((c: { type: string }) => c.type === 'text').map((c: { text: string }) => c.text).join('').trim()
}
