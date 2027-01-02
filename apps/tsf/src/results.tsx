import { Key } from './chart'
import { copy, number } from './copy'
import {
  compare,
  scenarios,
  included,
  models,
  targets,
  best,
  type Settings,
  type Scenario,
  type Method,
} from './experiment'

export type Update = (next: Partial<Settings>) => void
type Props = { groups: Map<Scenario, ReturnType<typeof compare>>; settings: Settings; update: Update }
function focusChart() {
  const chart = document.getElementById('forecast')
  chart?.focus({ preventScroll: true })
  chart?.scrollIntoView({ block: 'start' })
}
export function Results({ groups, settings, update }: Props) {
  const { lang, scenario, target, horizon, seed, scope } = settings
  const methods = included[scope]
  const c = copy[lang]
  const { scores, mean, wins, changes } = groups.get(scenario)!
  const current = scores[seed - 1]
  const winner = best(current[target], scope)
  const leader = best(mean[target], scope)
  const value = (x: number) => number(lang, x, x > 0 && x < 0.001 ? 6 : 3)
  function winCount(method: Method) {
    const count = wins[target][method]
    if (!count) return 0
    const seeds = scores.flatMap((s, i) => (best(s[target], scope) === method ? [i + 1] : []))
    const nextSeed = seeds.find((n) => n > seed) ?? seeds[0]
    if (nextSeed === seed) return count
    const label = [c[method], c.wins, count, c.open, c.run, nextSeed].join(' · ')
    return (
      <button
        className="show-win"
        title={label}
        aria-label={label}
        onClick={() => {
          update({ seed: nextSeed })
          focusChart()
        }}
      >
        {count}
      </button>
    )
  }
  const next = changes.find((n) => n > seed) ?? changes[0]
  return (
    <>
      <div className="results">
        <section className="panel" aria-labelledby="mae-heading">
          <h2 id="mae-heading">
            {c.mae} <span>(MAE, m³/h)</span>
          </h2>
          <table className="score-table">
            <caption className="sr">
              {c[scenario]}, {c[target]}, {horizon} s
            </caption>
            <thead>
              <tr>
                <th>{c.method}</th>
                <th>{c.current}</th>
                <th>{c.average}</th>
                <th>{c.wins}</th>
              </tr>
            </thead>
            <tbody>
              {methods.map((m) => (
                <tr key={m} data-method={m}>
                  <th scope="row">
                    <span>
                      <Key name={m} />
                      {c[m]}
                    </span>
                  </th>
                  {[current[target], mean[target]].map((row, index) => {
                    const lowest = m === (index === 0 ? winner : leader)
                    return (
                      <td key={index} className={lowest ? 'lowest' : ''}>
                        {lowest && <span className="sr">{c.best} </span>}
                        {value(row[m])}
                      </td>
                    )
                  })}
                  <td className="win-count">{winCount(m)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p role="status" className="winner" data-best={winner}>
            {c.best} · {c[target]} · {horizon} s <strong>{c[winner]}</strong>
          </p>
          <p className="hint">{c.winNote}</p>
        </section>
        <section className="panel" aria-labelledby="changes-heading">
          <h2 id="changes-heading">
            {c.flip} <span>· {horizon} s</span>
          </h2>
          <p className="hint">{c.flips}</p>
          <div className="bars">
            {scenarios.map((id) => {
              const count = groups.get(id)!.changes.length
              return (
                <button
                  key={id}
                  data-scenario={id}
                  aria-pressed={id === scenario}
                  onClick={() => update({ scenario: id })}
                >
                  <span>{c[id]}</span>
                  <span className="track">
                    <span style={{ width: count + '%' }} />
                  </span>
                  <b>{count} / 100</b>
                </button>
              )
            })}
          </div>
          <p className="pair">
            {c.compare} · {c.first} <b>{c[best(current.sensor, scope)]}</b> / {c.second}{' '}
            <b>{c[best(current.process, scope)]}</b>
          </p>
          {next && next !== seed && changes.length < 100 && (
            <button className="example" onClick={() => update({ seed: next })}>
              {c.inspect} → {next}
            </button>
          )}
        </section>
      </div>
      {scope !== 'original' && <Matrix groups={groups} settings={settings} update={update} />}
    </>
  )
}

// Use the same unrounded means as the run table. Compare only the three
// foundation models here, even when the chart includes the two baselines.
function Matrix({ groups, settings, update }: Props) {
  const { lang, horizon } = settings
  const c = copy[lang]
  function difference(value: number) {
    const sign = value < 0 ? '−' : value > 0 ? '+' : ''
    return sign + number(lang, Math.abs(value), Math.abs(value) < 0.001 ? 5 : 3)
  }
  return (
    <section className="panel matrix" aria-labelledby="matrix-heading">
      <h2 id="matrix-heading">
        {c.matrix} <span>· {horizon} s · MAE (m³/h)</span>
      </h2>
      <p className="hint" id="matrix-note">
        {c.matrixNote} {c.matrixAction}
      </p>
      <table aria-describedby="matrix-note">
        <caption className="sr">
          {c.matrix} · {horizon} s
        </caption>
        <thead>
          <tr>
            <th scope="col">
              {c.scenario} / {c.target}
            </th>
            {models.map((m) => (
              <th key={m} scope="col">
                {c[m]}
              </th>
            ))}
          </tr>
        </thead>
        {scenarios.map((scenario) => (
          <tbody key={scenario}>
            {targets.map((target) => {
              const mean = groups.get(scenario)!.mean[target]
              const winner = best(mean, 'models')
              const active = scenario === settings.scenario && target === settings.target
              return (
                <tr key={target} data-row={scenario + '-' + target} data-active={active}>
                  <th scope="row">
                    <button
                      aria-label={[c.open, c[scenario], c[target]].join(' · ')}
                      aria-current={active}
                      onClick={() => {
                        update({ scenario, target })
                        focusChart()
                      }}
                    >
                      {c[scenario]} <small>{target === 'sensor' ? c.first : c.second} ↗</small>
                    </button>
                  </th>
                  {models.map((m) => (
                    <td key={m} className={winner === m ? 'lowest' : ''}>
                      {winner === m && <span className="sr">{c.best} </span>}
                      {number(lang, mean[m], 3)}
                      {m !== 'chronos' && (
                        <small>
                          <span className="sr">{c.delta} </span>({difference(mean[m] - mean.chronos)})
                        </small>
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        ))}
      </table>
    </section>
  )
}
