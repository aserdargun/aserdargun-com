import { useState, useEffect, useMemo } from 'react'
import { createRoot } from 'react-dom/client'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Chart } from './chart'
import { copy } from './copy'
import {
  best,
  compare,
  horizons,
  scopes,
  pair,
  readSettings,
  scenarios,
  targets,
  type Data,
  type Settings,
  type Scenario,
} from './experiment'
import { Guide, Notes } from './guide'
import { Results, type Update } from './results'
import metadata from '../experiment/models.json' with { type: 'json' }
import './style.css'

function Controls({ settings, update }: { settings: Settings; update: Update }) {
  const { lang, scenario, seed, target } = settings
  const c = copy[lang]
  return (
    <div className="panel controls">
      <label>
        {c.scenario}
        <select value={scenario} onChange={(e) => update({ scenario: e.target.value as Scenario })}>
          {scenarios.map((s) => (
            <option key={s} value={s}>
              {c[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="run">
        <label htmlFor="seed">{c.run}</label>
        <div className="stepper">
          <button aria-label={c.prev} disabled={seed === 1} onClick={() => update({ seed: seed - 1 })}>
            <ChevronLeft size={19} />
          </button>
          <select id="seed" value={seed} onChange={(e) => update({ seed: Number(e.target.value) })}>
            {Array.from({ length: 100 }, (_, i) => (
              <option key={i} value={i + 1}>
                {String(i + 1).padStart(2, '0')} / 100
              </option>
            ))}
          </select>
          <button aria-label={c.next} disabled={seed === 100} onClick={() => update({ seed: seed + 1 })}>
            <ChevronRight size={19} />
          </button>
        </div>
      </div>
      <div className="target" role="group" aria-label={c.target}>
        <span>{c.target}</span>
        <div className="segment">
          {targets.map((t) => (
            <button key={t} aria-pressed={t === target} onClick={() => update({ target: t })}>
              {c[t]}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function Laboratory({ data, settings, update }: { data: Data; settings: Settings; update: Update }) {
  const { lang, scenario, seed, horizon, scope } = settings
  const c = copy[lang]
  const run = data[scenario][seed - 1]
  const groups = useMemo(
    () => new Map(scenarios.map((id) => [id, compare(data[id], horizon, scope)])),
    [data, horizon, scope],
  )
  const winner = best(groups.get(scenario)!.scores[seed - 1][settings.target], scope)
  return (
    <>
      <header>
        <div>
          <h1>{c.question}</h1>
          <p>
            <b>P-101</b> <span>/</span> {c.meta}
          </p>
        </div>
        <Guide run={run} settings={settings} />
      </header>
      <Controls settings={settings} update={update} />
      <div className="scope" role="group" aria-label={c.scope}>
        <div className="segment">
          {scopes.map((id) => (
            <button
              key={id}
              data-scope={id}
              aria-pressed={id === scope}
              onClick={() => update({ scope: id })}
            >
              {c[id]}
            </button>
          ))}
        </div>
        <p>{c.scopeNote[scope]}</p>
      </div>
      <Chart run={run} settings={settings} winner={winner} />
      <div className="context">
        <p>{c.explanation[scenario]}</p>
        <div className="horizon" role="group" aria-label={c.scoring}>
          <span>{c.scoring}</span>
          <div className="segment">
            {horizons.map((h) => (
              <button key={h} aria-pressed={h === horizon} onClick={() => update({ horizon: h })}>
                {h} s
              </button>
            ))}
          </div>
        </div>
      </div>
      {horizon !== 60 && (
        <p className="notice" role="status">
          {c.horizonNote} {horizon} {c.suffix}
        </p>
      )}
      <Results groups={groups} settings={settings} update={update} />
      <p className="stored">{c.stored}</p>
      <Notes lang={lang} />
    </>
  )
}

async function loadExperiment() {
  async function read(file: string) {
    const response = await fetch(import.meta.env.BASE_URL + 'p101/' + file)
    if (!response.ok) throw Error(file)
    return response.json()
  }
  const [traces, chronos, timesfm, moirai] = await Promise.all([
    read('traces.json'),
    read(metadata.chronos.file),
    read(metadata.timesfm.file),
    read(metadata.moirai.file),
  ])
  return pair(traces, chronos, timesfm, moirai)
}

function App() {
  const [settings, set] = useState(() => readSettings(new URLSearchParams(location.search)))
  const [data, save] = useState<Data>()
  const [failed, fail] = useState(false)
  const c = copy[settings.lang]
  const update: Update = (next) => set((current) => ({ ...current, ...next }))

  useEffect(() => {
    loadExperiment()
      .then(save)
      .catch(() => fail(true))
  }, [])
  useEffect(() => {
    const url = new URL(location.href)
    const defaults = readSettings(new URLSearchParams())
    for (const [key, value] of Object.entries(settings)) {
      if (key !== 'lang' && defaults[key as keyof Settings] === value) url.searchParams.delete(key)
      else url.searchParams.set(key, String(value))
    }
    history.replaceState(null, '', url)
    document.documentElement.lang = settings.lang
    document.title = 'TSF — ' + c.title
    document
      .querySelector('meta[name=description]')
      ?.setAttribute('content', c.question + ' P-101 · ' + c.stored)
  }, [settings, c])

  return (
    <main>
      <div className="local">
        <b>TSF · {c.title}</b>
        <div className="lang-switch" role="group" aria-label={c.language}>
          {(['tr', 'en'] as const).map((lang) => (
            <button
              key={lang}
              lang={lang}
              aria-pressed={settings.lang === lang}
              onClick={() => update({ lang })}
            >
              {lang.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      {failed ? (
        <div role="alert">
          <p>{c.error}</p>
          <button className="action" onClick={() => location.reload()}>
            {c.retry}
          </button>
        </div>
      ) : data ? (
        <Laboratory data={data} settings={settings} update={update} />
      ) : (
        <p role="status">{c.loading}</p>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
