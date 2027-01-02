import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { CameraView } from './Camera'
import type { Lang } from './copy'
import { actionText, observation, pressure, tags } from './copy'
import { pair, score } from './experiment'
import type { Scene } from './experiment'
import { finished, last } from './policy'
import type { Log } from './policy'

type RunProps = { log: Log; world: Scene; lang: Lang }

export function Trace({ log, lang }: Pick<RunProps, 'log' | 'lang'>) {
  return (
    <ol className="trace">
      {log.map((step, i) => (
        <li key={i}>
          <strong>{actionText(step.action, lang)}</strong>
          <span>
            {step.frame.camera === 'front' ? 'CAM 01' : 'CAM 02'} · {tags(step, lang)}
            {step.reading !== null ? ' · ' + pressure(step.reading, lang) : ''}
          </span>
        </li>
      ))}
    </ol>
  )
}

export function Comparison({ log, world, lang }: RunProps) {
  const tr = lang === 'tr'
  const panel = useRef<HTMLElement>(null)
  const runs = pair(world, log)
  const [cursor, setCursor] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const length = Math.max(runs.immediate.length, runs.inspect.length)
  const strategies = [
    { id: 'immediate', title: tr ? 'Hemen seç' : 'Choose now', run: runs.immediate },
    { id: 'inspect', title: tr ? 'Önce gözle' : 'Observe first', run: runs.inspect },
  ]
  const columns = tr
    ? ['Yaklaşım', 'Hedef', 'İbre okuması', 'Ek açı', 'Yakınlaşma']
    : ['Strategy', 'Target', 'Dial reading', 'Extra views', 'Zooms']
  const complete = finished(log)
  const reveal = cursor !== null || complete || world.mask === 'clear'
  useEffect(() => {
    if (cursor === null || !playing) return
    if (cursor >= length - 1) {
      setPlaying(false)
      return
    }
    const timer = window.setTimeout(() => setCursor(cursor + 1), 1800)
    return () => window.clearTimeout(timer)
  }, [cursor, playing, length])
  function show(i: number) {
    setPlaying(false)
    setCursor(i)
  }
  function play() {
    if (cursor === null || cursor === length - 1) {
      setCursor(0)
      panel.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
    }
    setPlaying(!playing)
  }
  return (
    <section className="comparison" ref={panel} aria-labelledby="comparison-title">
      <div className="section-heading">
        <div>
          <h2 id="comparison-title">{tr ? 'Kararları karşılaştır' : 'Compare decisions'}</h2>
          <p>
            {tr
              ? 'Aynı talimat ve ilk görüntü. Etiket yoksa biri A’yı seçer, diğeri yeni bir açı dener.'
              : 'Same instruction and first view. Without labels, one picks A and the other tries another angle.'}
          </p>
        </div>
        <button className="outline play" onClick={play}>
          {playing ? <Pause /> : <Play fill="currentColor" />}
          {playing ? (tr ? 'Duraklat' : 'Pause') : tr ? 'Karşılaştırmayı oynat' : 'Play comparison'}
        </button>
      </div>
      {cursor !== null && (
        <div className="replay">
          <div className="transport">
            <button
              disabled={cursor === 0}
              aria-label={tr ? 'Önceki kare' : 'Previous frame'}
              onClick={() => show(cursor - 1)}
            >
              <ChevronLeft />
            </button>
            <span aria-live="polite">
              {tr ? 'Adım' : 'Step'} {cursor + 1} / {length}
            </span>
            <button
              disabled={cursor === length - 1}
              aria-label={tr ? 'Sonraki kare' : 'Next frame'}
              onClick={() => show(cursor + 1)}
            >
              <ChevronRight />
            </button>
            <button
              aria-label={tr ? 'Oynatıcıyı kapat' : 'Close replay'}
              onClick={() => {
                setPlaying(false)
                setCursor(null)
              }}
            >
              <X />
            </button>
          </div>
          {strategies.map(({ id, title, run }) => {
            const trace = run.slice(0, cursor + 1)
            const step = last(trace)
            return (
              <article key={id}>
                <h3>{title}</h3>
                <CameraView world={world} lang={lang} step={step} />
                <strong>{actionText(step.action, lang)}</strong>
                <p>{observation(trace, score(world, trace), lang)}</p>
              </article>
            )
          })}
        </div>
      )}
      {reveal && (
        <div className="results">
          <table
            aria-label={tr ? 'Deney kaydından hesaplanan sonuçlar' : 'Results scored from recorded actions'}
          >
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col} scope="col">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ...strategies,
                ...(complete ? [{ id: 'you', title: tr ? 'Senin denemen' : 'Your run', run: log }] : []),
              ].map(({ id, title, run }) => {
                const end = last(run)
                const s = score(world, run)
                const verdict = (pass: boolean) =>
                  pass ? (tr ? 'doğru' : 'correct') : tr ? 'yanlış' : 'wrong'
                const reason = s.unnecessaryStop
                  ? tr
                    ? 'Gereksiz duruş'
                    : 'Unnecessary stop'
                  : end.action.kind === 'ask'
                    ? tr
                      ? 'Yanıt bekliyor'
                      : 'Awaiting reply'
                    : tr
                      ? 'Seçim yok'
                      : 'No selection'
                return (
                  <tr key={id} data-run={id}>
                    <th scope="row">{title}</th>
                    <td data-label={columns[1]} data-correct={s.target}>
                      {s.target === null
                        ? reason
                        : s.selected +
                          ' · ' +
                          verdict(s.target) +
                          (s.uncertain ? (tr ? ' (tahmin)' : ' (guess)') : '')}
                    </td>
                    <td data-label={columns[2]} data-correct={s.reading}>
                      {s.reading !== null ? pressure(end.reading!, lang) + ' · ' + verdict(s.reading) : '—'}
                    </td>
                    <td data-label={columns[3]}>{s.views}</td>
                    <td data-label={columns[4]}>{s.zooms}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      {reveal && (
        <p className="tip">
          {tr
            ? 'İbre puanı seçilen manometreye aittir. Yanlış hedefteki ibre de doğru okunabilir. Her kamera geçişi bir ek gözlemdir.'
            : 'Dial accuracy refers to the selected gauge. A robot can read the wrong gauge correctly. Each camera change adds one observation.'}
        </p>
      )}
      <details className="records">
        <summary>
          {tr ? 'Deney kaydı' : 'Experiment log'} · {log.length}{' '}
          {tr ? 'adım' : log.length === 1 ? 'step' : 'steps'}
        </summary>
        <h3>{tr ? 'Senin denemen' : 'Your run'}</h3>
        <Trace log={log} lang={lang} />
        {reveal &&
          strategies.map(({ id, title, run }) => (
            <div key={id}>
              <h3>{title}</h3>
              <Trace log={run} lang={lang} />
            </div>
          ))}
      </details>
    </section>
  )
}
