import { useEffect, useState } from 'react'
import { useT } from '../i18n'
import { requestChart, sampleChart, type BirthInput, type Chart } from '../services/astrology'
import { useAuth } from '../services/auth'
import { loadProfile } from '../services/profile'
import { useStoredState } from '../services/storage'
import { Basics } from '../components/Basics'
import { BirthForm } from '../components/BirthForm'
import { ChartResults } from '../components/ChartResults'
import { PageHead } from '../components/PageHead'

type View = { kind: 'form' } | { kind: 'sample' } | { kind: 'pending' } | { kind: 'mine'; chart: Chart }
const blank: BirthInput = { name: '', date: '', time: '', timeUnknown: false, place: '' }
const withoutTime = (c: Chart): Chart => ({ ...c, ascendant: null, cusps: null })

export function ChartPage() {
  const t = useT().chart
  const [input, setInput] = useStoredState('shefae.birth', blank, 'session')
  const [view, setView] = useState<View>({ kind: 'form' })
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const { account } = useAuth()

  // Fill an untouched form with the details saved in the account.
  useEffect(() => {
    if (!account) return
    let live = true
    loadProfile(account.id).then((p) => { if (live && p) setInput((now) => (now.name || now.date || now.time || now.place || now.timeUnknown ? now : p)) })
    return () => { live = false }
  }, [account])

  useEffect(() => {
    if (view.kind === 'form') return
    scrollTo(0, 0)
    document.getElementById('results-title')?.focus({ preventScroll: true })
  }, [view])

  const submit = async () => {
    setBusy(true); setFailed(false)
    const res = await requestChart(input)
    setBusy(false)
    if (res.status === 'ok') setView({ kind: 'mine', chart: input.timeUnknown ? withoutTime(res.chart) : res.chart })
    else if (res.status === 'not_configured') setView({ kind: 'pending' })
    else setFailed(true)
  }

  if (view.kind !== 'form') {
    const mine = view.kind === 'mine'
    const chart = view.kind === 'mine' ? view.chart : view.kind === 'pending' && input.timeUnknown ? withoutTime(sampleChart) : sampleChart
    return <>
      <ChartResults chart={chart} title={mine ? t.result.mine(input.name.trim()) : t.result.sample}
        note={mine ? undefined : view.kind === 'pending' ? t.result.pending(input.name.trim()) : t.result.sampleNote}
        actions={<button className="btn quiet" onClick={() => { setView({ kind: 'form' }); scrollTo(0, 0) }}>{view.kind === 'sample' ? t.result.back : t.result.edit}</button>} />
      <Basics />
    </>
  }
  return <>
    <PageHead tone="lavender" title={t.title} lead={t.lead}>
      <BirthForm value={input} onChange={setInput} onSubmit={submit} onSample={() => setView({ kind: 'sample' })} busy={busy} failed={failed} />
    </PageHead>
    <Basics />
  </>
}
