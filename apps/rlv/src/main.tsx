import { useEffect, useState } from 'react'
import { start, type LabProps } from '@aserdargun/lab-ui'
import { lesson } from './lesson'
import { Rewards } from './rewards'
import { Policy } from './policy'
import { Audit } from './audit'
import { candidates, defaults, keyFor, score, type Settings, type Inputs } from './model'
import inputUrl from '../.generated/inputs.json?url'
import sensorUrl from '../.generated/sensors.json?url'
import processUrl from '../.generated/processFlows.json?url'
import '../../jpa/src/style.css'
import '@aserdargun/lab-ui/lab.css'
import './style.css'

// The app shell unmounts the experiment when reading the guide. Keep the
// notebook in this tab's memory, including the comparison baseline.
const notebook = {
  config: defaults,
  before: null as Settings | null,
  selected: 0,
  rounds: 4,
  cost: 25,
  heldOut: false,
}
function useDataset<V>(url: string, enabled = true) {
  const [data, put] = useState<Record<string, V>>()
  const [failed, fail] = useState(false)
  const [attempt, tryAgain] = useState(0)
  useEffect(() => {
    if (!enabled || data) return
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error('P-101')
        return response.json()
      })
      .then((value) => {
        if (!controller.signal.aborted) put(value)
      })
      .catch(() => {
        if (!controller.signal.aborted) fail(true)
      })
    return () => controller.abort()
  }, [enabled, url, attempt, data])
  return {
    data,
    failed,
    retry: () => {
      fail(false)
      tryAgain((n) => n + 1)
    },
  }
}
function Experiments({ page, t }: LabProps) {
  const [config, setConfig] = useState(notebook.config)
  const [before, compare] = useState(notebook.before)
  const [selected, select] = useState(notebook.selected)
  const [rounds, setRounds] = useState(notebook.rounds)
  const [cost, setCost] = useState(notebook.cost)
  const [heldOut, setHeldOut] = useState(notebook.heldOut)
  useEffect(() => {
    Object.assign(notebook, { config, before, selected, rounds, cost, heldOut })
  }, [config, before, selected, rounds, cost, heldOut])
  const inputs = useDataset<Inputs>(inputUrl)
  const sensors = useDataset<number[]>(sensorUrl, !!inputs.data)
  const outcomes = useDataset<number[]>(processUrl, page === 'audit' && !!sensors.data)
  const missing = [inputs, sensors, ...(page === 'audit' ? [outcomes] : [])].find((x) => x.failed)
  if (missing)
    return (
      <p role="alert">
        {t('P-101 verisi yüklenemedi.', 'Could not load P-101 data.')}{' '}
        <button className="outline" onClick={missing.retry}>
          {t('Tekrar dene', 'Try again')}
        </button>
      </p>
    )
  const pool = inputs.data,
    observed = sensors.data
  if (!pool || !observed || (page === 'audit' && !outcomes.data))
    return <p role="status">{t('P-101 yükleniyor…', 'Loading P-101…')}</p>
  const evaluate = (s: Settings) => {
    const id = keyFor(s)
    const answers = candidates(pool[id], { named: s.named, age: s.age, check: s.check })
    return score(answers, observed[id], { evidence: s.evidence, decision: s.decision })
  }
  const key = keyFor(config)
  const lab = {
    t,
    config,
    rows: evaluate(config),
    selected,
    select,
    rounds,
    setRounds,
    past: pool[key].past,
    sensor: observed[key],
  }
  const update = (patch: Partial<Settings>, prior = config) => {
    const next = { ...config, ...patch }
    if ((Object.keys(next) as (keyof Settings)[]).some((k) => next[k] !== config[k])) {
      compare(prior)
      setConfig(next)
    }
  }
  if (page === 'policy') return <Policy {...lab} />
  if (page === 'audit' && outcomes.data)
    return (
      <Audit
        lab={lab}
        data={{ inputs: pool, sensors: observed, processFlows: outcomes.data }}
        cost={cost}
        setCost={setCost}
        heldOut={heldOut}
        setHeldOut={setHeldOut}
      />
    )
  return (
    <Rewards
      lab={lab}
      before={before}
      previous={before ? evaluate(before) : null}
      update={update}
      undo={() => before && update(before)}
    />
  )
}
start('rlv', lesson, Experiments)
