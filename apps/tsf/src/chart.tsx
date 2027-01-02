import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { included, methods as allMethods, type Method, type Run, type Settings } from './experiment'
import { copy, number } from './copy'

const roles = {
  past: { color: '#f8f9f6', dash: '' },
  target: { color: '#c8ff36', dash: '' },
  last: { color: '#ff9366', dash: '1 5' },
  chronos: { color: '#55e4ed', dash: '' },
  timesfm: { color: '#ff88b7', dash: '10 3 2 3' },
  moirai: { color: '#ffda63', dash: '4 3' },
  twin: { color: '#c5a0ff', dash: '7 5' },
}

export function Key({ name }: { name: keyof typeof roles }) {
  const { color, dash } = roles[name]
  return (
    <svg width="23" height="12" aria-hidden="true">
      <path d="M1 6H22" strokeWidth="2.5" strokeLinecap="round" stroke={color} strokeDasharray={dash} />
      {(name === 'past' || name === 'target') && <circle cx="12" cy="6" r="4" fill={color} />}
    </svg>
  )
}

// Scale to the entire run, including both targets, so switching the target or
// hiding an overlapping line never moves an unchanged forecast.
function axis(run: Run) {
  const values = [...run.past, ...run.process, ...run.sensor, ...allMethods.flatMap((m) => run[m])]
  const min = Math.min(...values)
  const max = Math.max(...values)
  const step = [0.05, 0.1, 0.2, 0.5, 1, 2, 5].find((n) => (max - min) / n <= 7) ?? 10
  const lo = Math.floor(min / step - 0.16)
  const hi = Math.ceil(max / step + 0.16)
  return {
    lo: lo * step,
    hi: hi * step,
    digits: step >= 1 ? 0 : step >= 0.1 ? 1 : 2,
    ticks: Array.from({ length: hi - lo + 1 }, (_, i) => (lo + i) * step),
  }
}

type Props = { run: Run; winner: Method; settings: Settings }
export function Chart({ run, winner, settings: { lang, target, horizon, scope } }: Props) {
  const c = copy[lang]
  const methods = included[scope]
  const [hidden, hide] = useState<Method[]>([])
  const [time, seek] = useState(40)
  const [playing, play] = useState(false)
  const ref = useRef<SVGSVGElement>(null)
  const [width, resize] = useState(960)
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      // A hidden plot can report zero width between layouts or during navigation.
      if (entry.contentRect.width > 55) resize(entry.contentRect.width)
    })
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    if (!playing) return
    if (time === 80) {
      play(false)
      return
    }
    const timer = window.setTimeout(() => seek(time + 1), 300)
    return () => window.clearTimeout(timer)
  }, [playing, time])

  const compact = width < 530
  const left = 43,
    right = width - 12,
    top = 34,
    bottom = compact ? 232 : 258
  const yAxis = axis(run)
  const x = (second: number) => left + ((right - left) * second) / 80
  const y = (v: number) => bottom - ((bottom - top) * (v - yAxis.lo)) / (yAxis.hi - yAxis.lo)
  function inspect(value: number) {
    play(false)
    seek(Math.max(0, Math.min(80, Math.round(value))))
  }
  function line(name: keyof typeof roles, values: number[], start: number) {
    const { color, dash } = roles[name]
    const points = values.map((v, i) => x(i + start) + ',' + y(v)).join(' ')
    // The target is slightly wider so it remains visible under a coincident twin.
    return (
      <g key={name} data-series={name}>
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth={name === 'target' ? 3.8 : 2.2}
          strokeLinejoin="round"
          strokeLinecap="round"
          strokeDasharray={dash}
        />
        {name === 'past' &&
          values.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={compact ? 1.7 : 3} fill={color} />)}
        {values[time - start] !== undefined && (
          <circle
            cx={x(time)}
            cy={y(values[time - start])}
            r={4.6}
            fill={color}
            stroke="#101513"
            strokeWidth={1.5}
          />
        )}
      </g>
    )
  }
  const future = time >= 21
  const readout = future
    ? ([
        [c[target], run[target][time - 21]],
        ...methods.map((m) => [c[m], run[m][time - 21]] as const),
      ] as const)
    : ([[c.past, run.past[time]]] as const)
  const spoken = readout.map(([key, v]) => key + ' ' + number(lang, v, 3) + ' m³/h').join(', ')
  return (
    <section className="panel visual" id="forecast" tabIndex={-1} aria-labelledby="plot-heading">
      <div className="plot-head">
        <h2 id="plot-heading">
          {c.flow}{' '}
          <span>
            (m³/h) · {c.run} {run.seed}
          </span>
        </h2>
        <span className="compact-result">
          {c.best} · {horizon} s <b>{c[winner]}</b>
        </span>
        <div className="legend" role="group" aria-label={c.chartControls}>
          <span>
            <Key name="past" />
            {c.past}
          </span>
          <span>
            <Key name="target" />
            {c[target]}
          </span>
          {methods.map((m) => (
            <button
              key={m}
              data-line={m}
              aria-pressed={!hidden.includes(m)}
              onClick={() => hide(hidden.includes(m) ? hidden.filter((a) => a !== m) : [...hidden, m])}
            >
              <Key name={m} />
              {c[m]}
              {included.models.includes(m) && ' P50'}
            </button>
          ))}
        </div>
      </div>
      <svg
        ref={ref}
        className="plot"
        role="img"
        aria-label={[c.chart, c[target], ...methods.filter((m) => !hidden.includes(m)).map((m) => c[m])].join(
          ' · ',
        )}
        aria-describedby="chart-description"
        width="100%"
        height={bottom + 42}
        onClick={(e) =>
          inspect(((e.clientX - e.currentTarget.getBoundingClientRect().left - left) * 80) / (right - left))
        }
      >
        <desc>{c.description}</desc>
        <rect x={left} y={top} width={x(20) - left} height={bottom - top} fill="#24312e" />
        {yAxis.ticks.map((v) => (
          <g key={v}>
            <text x={left - 8} y={y(v) + 4} textAnchor="end">
              {number(lang, v, yAxis.digits)}
            </text>
            <path d={'M' + left + ' ' + y(v) + 'H' + right} className="grid" />
          </g>
        ))}
        {(compact ? [0, 20, 40, 60, 80] : [0, 10, 20, 30, 40, 50, 60, 70, 80]).map((s) => (
          <g key={s}>
            <path d={'M' + x(s) + ' ' + top + 'V' + bottom} className="grid" />
            <text x={x(s)} y={bottom + 18} textAnchor="middle">
              {s}
            </text>
          </g>
        ))}
        <text x={x(40)} y={bottom + 37} textAnchor="middle">
          {c.time} (s)
        </text>
        <text x={x(10)} y="20" className="window" textAnchor="middle">
          {compact ? c.past : c.past + ' · ' + c.history}
        </text>
        <text x={x(50)} y="20" className="window" textAnchor="middle">
          {c.forecast} · 60 s
        </text>
        <path d={'M' + x(20) + ' 6V' + bottom} stroke="#e7ede9" strokeWidth="1.4" strokeDasharray="4 4" />
        <path d={'M' + x(time) + ' ' + top + 'V' + bottom} stroke="#dae0de" strokeOpacity=".65" />
        {line('past', run.past, 0)}
        {line('target', run[target], 21)}
        {methods.filter((m) => !hidden.includes(m)).map((m) => line(m, run[m], 21))}
        {horizon < 60 && (
          <g>
            <rect
              x={x(20 + horizon)}
              y={top}
              width={right - x(20 + horizon)}
              height={bottom - top}
              fill="#111614"
              opacity=".65"
            />
            <path
              d={'M' + x(20 + horizon) + ' ' + top + 'V' + bottom}
              stroke="#c8ff36"
              strokeDasharray="2 4"
            />
          </g>
        )}
      </svg>
      <p id="chart-description" className="sr">
        {c.description}
      </p>
      <input
        type="range"
        className="timeline"
        min="0"
        max="80"
        value={time}
        aria-label={c.cursor}
        aria-valuetext={time + ' s · ' + spoken}
        onChange={(e) => inspect(e.target.valueAsNumber)}
      />
      <div className="readout">
        <button
          className="play"
          aria-label={playing ? c.pause : c.play}
          onClick={() => {
            if (time === 80) seek(0)
            play(!playing)
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} fill="currentColor" />}
        </button>
        <strong>t = {time} s</strong>
        <div className="values">
          {readout.map(([key, v], i) => (
            <span key={key}>
              {key}{' '}
              <b style={{ color: roles[future ? (i === 0 ? 'target' : methods[i - 1]) : 'past'].color }}>
                {number(lang, v, 3)}
              </b>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
