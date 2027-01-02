import { useEffect, useEffectEvent, useState } from 'react'
import { ChevronDown, Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react'
import { evaluate, referenceLogs, type Log, type ReplayPosition } from './engine'
import { day, eventText, shiftLabel, type Translate } from './copy'

type Props = { t: Translate; log: Log }
export function Timeline({ log, t }: Props) {
  const text = eventText(t)
  return (
    <details className="panel" open>
      <summary>
        <ChevronDown aria-hidden="true" />
        {t('Olay kaydı', 'Event log')}
      </summary>
      <ol className="events">
        {log.map(({ name, time, shift }, i) => (
          <li key={i} data-event={name}>
            <span>{shiftLabel(shift, t)}</span>
            <time>
              {day(shift, t)} · {time}
            </time>
            <span>{text[name]}</span>
          </li>
        ))}
      </ol>
    </details>
  )
}

function Replay({ log, t, index, setIndex }: Props & { index: number; setIndex: (index: number) => void }) {
  const [playing, setPlaying] = useState(false)
  const event = log[index]
  const final = log.length - 1
  const tick = useEffectEvent(() => {
    if (!playing || index >= final || document.hidden) return
    if (index + 1 === final) setPlaying(false)
    setIndex(index + 1)
  })
  useEffect(() => {
    // A mobile browser can freeze the tab and later restore it without reloading.
    const pause = () => setPlaying(false)
    const onVisibility = () => {
      if (document.hidden) pause()
    }
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', pause)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', pause)
    }
  }, [])
  useEffect(() => {
    if (!playing) return
    const handle = window.setTimeout(() => tick(), 3400)
    return () => window.clearTimeout(handle)
  }, [index, playing, final])
  function seek(position: number) {
    setPlaying(false)
    setIndex(position)
  }
  return (
    <section className="replay">
      <h3>
        {t('Tekrar oynat', 'Replay')}{' '}
        <span>
          {index + 1} / {log.length}
        </span>
      </h3>
      <div aria-live="polite" aria-atomic="true">
        <b>
          {shiftLabel(event.shift, t)} · {day(event.shift, t)} · {event.time}
        </b>
        <p>{eventText(t)[event.name]}</p>
      </div>
      <div className="transport">
        <button
          type="button"
          aria-label={t('Önceki olay', 'Previous event')}
          disabled={index === 0}
          onClick={() => seek(index - 1)}
        >
          <StepBack />
        </button>
        <button
          type="button"
          onClick={() => {
            if (index === final) setIndex(0)
            setPlaying(!playing)
          }}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          {playing ? t('Durdur', 'Pause') : t('Oynat', 'Play')}
        </button>
        <button
          type="button"
          aria-label={t('Sonraki olay', 'Next event')}
          disabled={index === final}
          onClick={() => seek(index + 1)}
        >
          <StepForward />
        </button>
        <input
          type="range"
          min={0}
          max={final}
          value={index}
          aria-label={t('Olay seç', 'Choose an event')}
          aria-valuetext={index + 1 + ' / ' + log.length}
          onChange={(e) => seek(Number(e.currentTarget.value))}
        />
      </div>
    </section>
  )
}

type ResultsProps = Props & {
  reset: () => void
  position?: ReplayPosition
  onPosition: (position: ReplayPosition) => void
}
export function Results({ log, t, reset, position, onPosition }: ResultsProps) {
  const { trace, index } = position ?? { trace: 0, index: 0 }
  const logs = [log, ...referenceLogs]
  const scores = logs.map(evaluate)
  const names = [
    t('Senin denemen', 'Your run'),
    t('Doğrudan kullan', 'Reuse'),
    t('Yeniden doğrula', 'Recheck'),
  ]
  const labels: Record<keyof ReturnType<typeof evaluate>, string> = {
    stale: t('Eski kanıt kullanımı', 'Stale evidence used'),
    duplicates: t('Mükerrer iş', 'Duplicate work'),
    lost: t('Kayıp iş', 'Lost work'),
    resumed: t('Doğru noktadan devam', 'Correct resume'),
    verified: t('Doğrulanan kaynak', 'Sources verified'),
    human: t('Yerinde insan incelemesi', 'Justified human review'),
    additional: t('Ek ölçüm talebi', 'Additional reading requested'),
    unsupported: t('Kanıtsız kapatma', 'Unsupported closure'),
  }
  const messages = eventText(t)
  const outcome = scores[0]
  return (
    <>
      <section className="results" data-step="results">
        <div className="instrument">
          <h2>{t('Üç vardiyanın sonucu', 'After three shifts')}</h2>
          <p className="verdict">{messages[log[log.length - 1].name]}</p>
          <p>{messages.insufficient}</p>
          <ul>
            <li>
              {outcome.lost
                ? messages.lost
                : t(
                    'F17 karşılaştırması üçüncü vardiyaya ulaştı. M24 tek başına yeterli değil.',
                    'Comparison F17 reached the third shift. M24 alone is insufficient.',
                  )}
            </li>
            {outcome.duplicates > 0 && (
              <li>{t('İş defterinde aynı B24 fişi iki kez var.', 'The work log contains B24 twice.')}</li>
            )}
            <li>
              {outcome.stale === 0
                ? t(
                    'Ölçüm kimliği ve prosedür yeniden doğrulandı.',
                    'Both the measurement identity and the procedure were rechecked.',
                  )
                : log
                    .filter((e) => e.name === 'oldSensor' || e.name === 'oldRule')
                    .map((e) => messages[e.name])
                    .join(' ')}
            </li>
          </ul>
        </div>
        <div className="comparison">
          <h2>{t('Aynı olay, farklı kararlar', 'Same incident, different decisions')}</h2>
          <p>
            {t(
              'İki ajan aynı olayı izledi. Biri kısa notla başa döndü ve eski kayıtlara güvendi. Diğeri açık işi devretti, kaldığı yerden devam etti ve iki kaynağı da kontrol etti.',
              'Both reference agents received the same events. One restarted with a short note and trusted old records. The other preserved the task, resumed and checked both sources.',
            )}
          </p>
          <table>
            <caption>{t('Olay kaydından hesaplanan sayılar', 'Counts from each event log')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Sonuç', 'Outcome')}</th>
                {names.map((name) => (
                  <th key={name} scope="col">
                    {name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(Object.keys(labels) as Array<keyof typeof labels>).map((key) => (
                <tr key={key} data-result={key}>
                  <th scope="row">{labels[key]}</th>
                  {scores.map((score, i) => (
                    <td key={i}>{score[key]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="primary" onClick={reset}>
            <RotateCcw aria-hidden="true" />
            {t('Yeni deneme', 'New run')}
          </button>
        </div>
      </section>
      <div className="pick">
        <label>
          {t('İncelenecek kayıt', 'Log to inspect')}
          <select
            value={trace}
            onChange={(e) => onPosition({ trace: Number(e.currentTarget.value), index: 0 })}
          >
            {names.map((name, i) => (
              <option value={i} key={i}>
                {name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <Replay
        key={trace}
        log={logs[trace]}
        t={t}
        index={index}
        setIndex={(next) => onPosition({ trace, index: next })}
      />
      <Timeline log={logs[trace]} t={t} />
    </>
  )
}
