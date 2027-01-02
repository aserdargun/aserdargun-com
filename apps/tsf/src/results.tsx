import { Key } from './chart'
import { copy, number } from './copy'
import { compare, scenarios, methods, best, type Settings, type Scenario } from './experiment'

export type Update = (next: Partial<Settings>) => void
type Props = { groups: Map<Scenario, ReturnType<typeof compare>>; settings: Settings; update: Update }
export function Results({ groups, settings: { lang, scenario, target, horizon, seed }, update }: Props) {
  const c = copy[lang]
  const { scores, mean, wins, changes } = groups.get(scenario)!
  const current = scores[seed - 1]
  const winner = best(current[target])
  const leader = best(mean[target])
  const value = (x: number) => (x > 0 && x < 0.001 ? '<' + number(lang, 0.001, 3) : number(lang, x, 3))
  const next = changes.find((n) => n > seed) ?? changes[0]
  return (
    <div className="results">
      <section className="panel" aria-labelledby="mae-heading">
        <h2 id="mae-heading">
          {c.mae} <span>(MAE, m³/h)</span>
        </h2>
        <table>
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
                <td>{wins[target][m]}</td>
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
          {c.compare} · {c.first} <b>{c[best(current.sensor)]}</b> / {c.second}{' '}
          <b>{c[best(current.process)]}</b>
        </p>
        {next && next !== seed && changes.length < 100 && (
          <button className="example" onClick={() => update({ seed: next })}>
            {c.inspect} → {next}
          </button>
        )}
      </section>
    </div>
  )
}
