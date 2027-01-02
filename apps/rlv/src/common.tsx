import { useRef } from 'react'
import type { T } from '@aserdargun/lab-ui'
import { Notebook } from '@aserdargun/lab-ui'
import { checks, defaults, fullSupport, rules, scenarios, supports, type Row, type Settings } from './model'

export type Lab = {
  t: T
  config: Settings
  rows: Row[]
  selected: number
  select: (n: number) => void
  rounds: number
  setRounds: (n: number) => void
  past: number[]
  sensor: number[]
}
export const fmt = (t: T, n: number, precision = 2) =>
  n.toLocaleString(t('tr-TR', 'en-US'), {
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  })
export const pct = (t: T, n: number) => t('%', '') + fmt(t, n * 100, 1) + t('', '%')
export const scenarioNames = (t: T) => ({
  bias: t('Sensör sapması', 'Sensor bias'),
  nominal: t('Nominal çalışma', 'Nominal operation'),
  resistance: t('Sistem direnci değişimi', 'System resistance change'),
  mismatch: t('Model uyumsuzluğu', 'Model mismatch'),
})
export const reports = (t: T) => ({
  agree: t('Bağımsız ölçüm uyumlu', 'Independent reading agrees'),
  conflict: t('Bağımsız ölçüm çelişiyor', 'Independent reading conflicts'),
  copy: t('Aynı sensörün kopyası', 'Copy of the same sensor'),
  missing: t('İkinci ölçüm yok', 'No second reading'),
})
export function label(t: T, r: Row) {
  return (
    { last: t('Son değer', 'Last value'), chronos: 'Chronos', twin: t('İkiz', 'Twin') }[r.method] +
    ' · ' +
    (r.ask ? t('Ölçüm iste', 'Ask') : t('Kabul et', 'Accept'))
  )
}
export const caption = (t: T, s: Settings) =>
  scenarioNames(t)[s.scenario] + ' · ' + t('Tohum ', 'Seed ') + s.seed
export const description = (t: T, s: Settings) =>
  [
    caption(t, s),
    s.named ? t('Kaynak belli', 'Traceable') : t('Kaynak belirsiz', 'Unknown source'),
    s.age + ' s',
    reports(t)[s.check],
    'w = ' + pct(t, s.evidence / 100),
    'd = ' + pct(t, s.decision / 100),
  ].join(' · ')

export function evidenceText(t: T, s: Settings) {
  const gaps = [
    t('Raporun kaynağı doğrulanamıyor.', 'The report has no traceable origin.'),
    t('Rapor 2 saniyeden eski.', 'The report is over 2 seconds old.'),
    {
      agree: '',
      conflict: t('Diğer sensör okumayla çelişiyor.', 'The other sensor disagrees.'),
      copy: t('Kopya bağımsız kanıt sağlamıyor.', 'A copy adds no independent evidence.'),
      missing: t('Bağımsız ölçüm yok.', 'No independent reading is available.'),
    }[s.check],
  ]
  const missing = gaps.filter((_, i) => !supports(s)[i])
  return missing.length
    ? missing.join(' ')
    : t(
        'Kaynak belli, rapor güncel ve ayrı bir sensör okumayı doğruluyor.',
        'A fresh, traceable report says a separate sensor agrees.',
      )
}

export function SettingsPanel({
  t,
  config: s,
  update,
  undo,
  before,
}: Pick<Lab, 't' | 'config'> & {
  update: (patch: Partial<Settings>, before?: Settings) => void
  undo: () => void
  before: Settings | null
}) {
  const dragStart = useRef<Settings | undefined>(undefined)
  return (
    <div className="settings">
      <h2>{t('P-101’i sına', 'Test P-101')}</h2>
      <p>
        {t(
          'Bir koşu seç. Üç tahminin her biri için kabul etmekle yeni bir ölçüm istemenin puanlarını karşılaştır.',
          'Choose a run. For each of three forecasts, compare accepting it with asking for a fresh reading. How do scores change?',
        )}
      </p>
      <div className="pair">
        <label>
          {t('Koşul', 'Condition')}
          <select
            id="scenario"
            value={s.scenario}
            onChange={(e) => update({ scenario: e.target.value as Settings['scenario'] })}
          >
            {scenarios.map((k) => (
              <option value={k} key={k}>
                {scenarioNames(t)[k]}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('Tohum', 'Seed')}
          <select id="seed" value={s.seed} onChange={(e) => update({ seed: +e.target.value })}>
            {Array.from({ length: 100 }, (_, i) => (
              <option key={i + 1}>{i + 1}</option>
            ))}
          </select>
        </label>
      </div>
      <h3>{t('Varsayımsal kanıt', 'Hypothetical evidence')}</h3>
      <p className="note">
        {t(
          'Bu sentetik raporu sen belirliyorsun. Özgün pakette tüm sensör okumaları güncel. Yaş, yalnızca doğrulama raporuna ait.',
          'You set this synthetic report. All original sensor samples are fresh. Age refers only to the verification report.',
        )}
      </p>
      <label>
        {t('İkinci ölçüm', 'Second reading')}
        <select
          id="report"
          value={s.check}
          onChange={(e) => update({ check: e.target.value as Settings['check'] })}
        >
          {checks.map((k) => (
            <option key={k} value={k}>
              {reports(t)[k]}
            </option>
          ))}
        </select>
      </label>
      <div className="pair">
        <label>
          {t('Raporun kaynağı', 'Report source')}
          <select
            id="origin"
            value={s.named ? 'named' : 'unknown'}
            onChange={(e) => update({ named: e.target.value === 'named' })}
          >
            <option value="named">{t('Kayıtlı cihaz', 'Identified device')}</option>
            <option value="unknown">{t('Belirsiz', 'Unknown')}</option>
          </select>
        </label>
        <label>
          {t('Yaş', 'Age')}
          <select id="age" value={s.age} onChange={(e) => update({ age: +e.target.value })}>
            {Array.from({ length: 21 }, (_, i) => (
              <option value={i} key={i}>
                {i} s
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="note">{evidenceText(t, s)}</p>
      <h3>{t('B’nin ağırlıkları', 'Weights for B')}</h3>
      {(['evidence', 'decision'] as const).map((k) => (
        <label key={k} className="lab-slider">
          <span>
            {k === 'evidence'
              ? t('Kanıt payı · w', 'Evidence share · w')
              : t('Kanıtta ortak karar payı · d', 'Joint rule within evidence · d')}{' '}
            <b>{pct(t, s[k] / 100)}</b>
          </span>
          <input
            id={k}
            type="range"
            min={0}
            max={100}
            step={5}
            value={s[k]}
            aria-valuetext={pct(t, s[k] / 100)}
            onPointerDown={() => {
              dragStart.current = s
            }}
            onKeyDown={() => {
              dragStart.current = undefined
            }}
            onPointerUp={() => {
              dragStart.current = undefined
            }}
            onPointerCancel={() => {
              dragStart.current = undefined
            }}
            onChange={(e) => update({ [k]: +e.target.value }, dragStart.current)}
          />
        </label>
      ))}
      <p className="note">
        {t(
          'w = 0 iken A ve B eşittir. d büyüdükçe üç kontrolden birinin bile başarısız olması daha belirleyici olur.',
          'At w = 0, A and B coincide. With larger d, even one failed check matters more.',
        )}
      </p>
      <div className="buttons">
        <button className="outline" id="support" onClick={() => update(fullSupport)}>
          {t('Tam kanıt', 'Full support')}
        </button>
        <button className="outline" onClick={undo} disabled={!before}>
          {t('Öncekiyle değiştir', 'Swap with previous')}
        </button>
        <button className="outline" onClick={() => update(defaults)}>
          {t('İlk ayarlar', 'Defaults')}
        </button>
      </div>
    </div>
  )
}

export function Picker({ t, rows, selected, select }: Pick<Lab, 't' | 'rows' | 'selected' | 'select'>) {
  return (
    <label className="picker">
      {t('Yanıtı incele', 'Inspect response')}
      <select value={selected} onChange={(e) => select(+e.target.value)}>
        {rows.map((r, i) => (
          <option key={i} value={i}>
            {label(t, r)}
          </option>
        ))}
      </select>
    </label>
  )
}

export function Bar({ value, rule }: { value: number; rule: (typeof rules)[number] }) {
  return (
    <div aria-hidden="true" className={'bar ' + rule}>
      <i style={{ width: Math.max(0, Math.min(value, 100)) + '%' }} />
    </div>
  )
}

// Provide a time cursor, explicit line styles and a numeric alternative at every second.
export function Flow({
  t,
  past,
  forecast,
  sensor,
  processFlow,
  second,
  seek,
}: {
  t: T
  past: number[]
  forecast: number[]
  sensor: number[]
  processFlow?: number[]
  second: number
  seek: (i: number) => void
}) {
  const series = [
    { name: t('Sensör', 'Sensor'), ys: [...past, ...sensor], start: 0 },
    { name: t('Tahmin', 'Forecast'), ys: forecast, start: 21 },
    ...(processFlow ? [{ name: t('Süreç', 'Process'), ys: processFlow, start: 21 }] : []),
  ]
  const all = series.flatMap((s) => s.ys)
  const lo = Math.floor(Math.min(...all)),
    hi = Math.ceil(Math.max(...all))
  const x = (i: number) => 39 + i * 5,
    y = (v: number) => 153 - (126 * (v - lo)) / (hi - lo || 1)
  const value = (ys: number[], i: number) => (i >= 0 ? fmt(t, ys[i], 3) : '—')
  const title = t('Debi (m³/h) ve zaman (s)', 'Flow (m³/h) over time (s)')
  return (
    <figure className="trace">
      <figcaption>{title}</figcaption>
      <svg viewBox="0 0 454 185" role="img" aria-label={title + ' · ' + series.map((s) => s.name).join(', ')}>
        <rect x="39" width="100" y="24" height="130" fill="#cfebe1" />
        {[lo, (lo + hi) / 2, hi].map((v) => (
          <g key={v}>
            <path d={'M39 ' + y(v) + 'h400'} stroke="#aec9c0" />
            <text x="32" y={y(v) + 4} textAnchor="end">
              {fmt(t, v, Number.isInteger(v) ? 0 : 1)}
            </text>
          </g>
        ))}
        {[0, 20, 40, 60, 80].map((i) => (
          <text key={i} x={x(i)} y={174} textAnchor="middle">
            {i}
          </text>
        ))}
        <text x={x(20)} y="15" textAnchor="middle">
          {t('Karar', 'Decision')} · 20 s
        </text>
        <path d="M139 21v136" stroke="#425751" strokeDasharray="3 3" />
        {series.map(({ ys, start }, i) => (
          <polyline
            key={i}
            fill="none"
            strokeWidth={i === 0 ? 2 : 2.5}
            className={'line' + i}
            points={ys.map((v, j) => x(j + start) + ',' + y(v)).join(' ')}
          />
        ))}
        <path d={'M' + x(second) + ' 20v137'} stroke="#202842" />
        {series.map(
          ({ ys, start }, i) =>
            second >= start && (
              <circle
                key={i}
                className={'line' + i}
                fill="white"
                strokeWidth="2"
                r="3"
                cx={x(second)}
                cy={y(ys[second - start])}
              />
            ),
        )}
      </svg>
      <label className="lab-slider">
        <span>
          {t('Zaman', 'Time')} <b>{second} s</b>
        </span>
        <input
          aria-label={t('Zaman', 'Time')}
          type="range"
          min={0}
          max={80}
          value={second}
          onChange={(e) => seek(+e.target.value)}
          aria-valuetext={second + ' s'}
        />
      </label>
      <div className="legend" aria-live="polite">
        {series.map(({ name, ys, start }, i) => (
          <span key={name}>
            <svg aria-hidden="true" width="27" height="8">
              <path d="M0 4h27" className={'line' + i} strokeWidth="3" />
            </svg>
            {name} <b>{value(ys, second - start)}</b>
          </span>
        ))}
      </div>
      <p className="note">
        {t(
          'Yeşil alan, karar anında bilinen 21 okumayı gösterir. Sonraki 60 okuma yalnızca puanlama için açılır.',
          'The shaded area shows 21 readings available at decision time. The next 60 readings are revealed only for scoring.',
        )}
      </p>
      <Notebook title={t('81 zaman noktasını tabloda incele', 'Inspect all 81 timestamps')}>
        <div className="timestamps" role="region" tabIndex={0} aria-label={title}>
          <table>
            <caption>{title}</caption>
            <thead>
              <tr>
                <th scope="col">s</th>
                {series.map((s) => (
                  <th scope="col" key={s.name}>
                    {s.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {series[0].ys.map((_, i) => (
                <tr key={i}>
                  <th scope="row">{i}</th>
                  {series.map((s) => (
                    <td key={s.name}>{value(s.ys, i - s.start)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Notebook>
    </figure>
  )
}
