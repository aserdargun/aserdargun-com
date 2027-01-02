import { useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FileText, Pause, Play, RotateCcw, SkipForward, Repeat2 } from 'lucide-react'
import { autoregressive, defaults, diffusion, measure, records, type Settings } from './experiment'
import { method, explanation, pairText, question, title, translate, type Language, type T } from './copy'
import { Decoder, Display } from './Diagram'
import { Comparison, Lesson } from './Lesson'
import './style.css'

const answers = records.flatMap((a) => records.map((b) => pairText({ code: a.code, unit: b.unit })))
type Controls = { t: T; settings: Settings; change: (patch: Partial<Settings>) => void }

function Evidence({ t, settings, change }: Controls) {
  const { prompt } = settings
  return (
    <div className="columns evidence">
      <section>
        <h2>
          <FileText size={22} strokeWidth={1.7} aria-hidden="true" />
          {t('Vardiya notu', 'Shift note')}
        </h2>
        <div className="template">
          <span>[{t('kod', 'code')}]</span> · {prompt.value} <span>[{t('birim', 'unit')}]</span>
        </div>
        <p>
          {prompt.time
            ? t(
                'İki yöntem de notun saatini ve iki kaydı görür. 42 sabit.',
                'Both methods see the note time and both records. 42 is fixed.',
              )
            : t(
                'İki yöntem de kayıtları görür. Notun saati bilinmiyor.',
                'Both methods see the records. The note time is unknown.',
              )}
        </p>
        <div className="context">
          <label htmlFor="time">{t('Notun saati', 'Note time')}</label>
          <select
            id="time"
            value={prompt.time ?? ''}
            onChange={(e) =>
              change({ prompt: { ...prompt, time: records.find((r) => r.time === e.target.value)?.time ?? null } })
            }
          >
            {records.map((r) => (
              <option key={r.time}>{r.time}</option>
            ))}
            <option value="">{t('Gizli', 'Hidden')}</option>
          </select>
        </div>
      </section>
      <div className="ledger">
        <table aria-label={t('Sentetik kaynak kayıtları', 'Synthetic source records')}>
          <thead>
            <tr>
              <th>{t('Saat', 'Time')}</th>
              <th>{t('Ekipman', 'Equipment')}</th>
              <th>{t('Ölçüm', 'Reading')}</th>
              <th>{t('Değer', 'Value')}</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.code} data-target={r.time === prompt.time}>
                <td>{r.time}</td>
                <td>{r.code}</td>
                <td>{r.quantity === 'flow' ? t('Debi', 'Flow') : t('Sıcaklık', 'Temperature')}</td>
                <td>
                  {r.value} {r.unit}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Options({
  t,
  settings,
  change,
  guess,
  predict,
  locked,
}: Controls & {
  guess: string
  predict: (value: string) => void
  locked: boolean
}) {
  const parallel = t('Paralel token', 'Parallel tokens')
  return (
    <div className="options">
      <div className="parallel" role="group" aria-label={parallel}>
        <span>{parallel}</span>
        {([1, 2] as const).map((n) => (
          <button
            key={n}
            aria-pressed={settings.parallel === n}
            onClick={() => {
              if (settings.parallel !== n) change({ parallel: n })
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <label>
        {t('Yeniden maskele', 'Remask')}
        <select
          id="remask"
          value={settings.remask}
          disabled={settings.parallel === 1}
          onChange={(e) => change({ remask: e.target.value as Settings['remask'] })}
        >
          <option value="unit">{t('Birim', 'Unit')}</option>
          <option value="code">{t('Kod', 'Code')}</option>
          <option value="off">{t('Kapalı', 'Off')}</option>
        </select>
      </label>
      <label className="predict">
        {t('Difüzyonda ilk çift?', 'First diffusion pair?')}
        <select id="guess" value={guess} onChange={(e) => predict(e.target.value)} disabled={locked}>
          <option value="">{t('Tahmin et', 'Predict')}</option>
          {answers.map((pair) => (
            <option key={pair}>{pair}</option>
          ))}
        </select>
      </label>
    </div>
  )
}

function Transport({
  t,
  cursor,
  end,
  playing,
  seek,
  toggle,
  reset,
  compare,
}: {
  t: T
  cursor: number
  end: number
  playing: boolean
  seek: (n: number) => void
  toggle: () => void
  reset: () => void
  compare: () => void
}) {
  const done = cursor === end
  const PlayIcon = playing ? Pause : done ? Repeat2 : Play
  const next = t('Bir kare ilerle', 'Next frame')
  const clear = t('Sıfırla', 'Reset')
  const frame = t('Kare', 'Frame')
  return (
    <>
      <div className="transport">
        <button className="primary" onClick={toggle} id="play">
          <PlayIcon size={17} fill={done ? 'none' : 'currentColor'} aria-hidden="true" />
          {playing ? t('Duraklat', 'Pause') : done ? t('Tekrarla', 'Replay') : t('Oynat', 'Play')}
        </button>
        <button id="next" aria-label={next} title={next} disabled={done} onClick={() => seek(cursor + 1)}>
          <SkipForward size={17} fill="currentColor" aria-hidden="true" />
        </button>
        <button id="reset" aria-label={clear} title={clear} onClick={reset}>
          <RotateCcw size={19} aria-hidden="true" />
        </button>
        <div className="scrub" role="group" aria-label={t('Deney akışı', 'Experiment timeline')}>
          <span>
            {frame} {cursor} / {end}
          </span>
          <div className="track">
            {Array.from({ length: end + 1 }, (_, i) => (
              <button
                key={i}
                data-done={i <= cursor}
                aria-label={frame + ' ' + i}
                title={frame + ' ' + i}
                aria-current={i === cursor ? 'step' : undefined}
                onClick={() => seek(i)}
              />
            ))}
          </div>
        </div>
        <button id="compare" onClick={compare}>
          {t('Karşılaştır', 'Compare')}
        </button>
      </div>
      <div className="scope">
        <span>
          {t('Sentetik kayıtlar · Kural tabanlı simülasyon', 'Synthetic records · Rule-based simulation')}
        </span>
        <span>
          {t(
            'Adımlar süreyi ölçmez. Maskeleme ayrı bir karedir.',
            'Steps do not measure time. Remasking has its own frame.',
          )}
        </span>
      </div>
    </>
  )
}

function App() {
  const [lang, setLang] = useState<Language>(() =>
    new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'tr',
  )
  const [settings, setSettings] = useState(defaults)
  const [cursor, setCursor] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [guess, setGuess] = useState('')
  const [seen, setSeen] = useState(false)
  const t = translate(lang)
  const { prompt } = settings
  const ar = autoregressive(prompt)
  const diff = diffusion(settings)
  const end = Math.max(ar.length, diff.length) - 1
  const left = ar.slice(0, cursor + 1)
  const right = diff.slice(0, cursor + 1)
  const r = measure(right, prompt)
  const first = r.firstPair && pairText(r.firstPair)

  function revealDecoders() {
    if (window.matchMedia('(max-width:760px)').matches)
      document.querySelector('.decoders')?.scrollIntoView({ block: 'nearest' })
  }
  function seek(n: number) {
    setPlaying(false)
    setCursor(n)
    if (n > 0) {
      setSeen(true)
      if (cursor === 0 && n !== end) revealDecoders()
    }
  }
  function reset() {
    seek(0)
    setSeen(false)
    setGuess('')
  }
  function change(patch: Partial<Settings>) {
    reset()
    setSettings({ ...settings, ...patch })
  }
  function toggle() {
    if (playing) return setPlaying(false)
    revealDecoders()
    if (cursor === end) setCursor(0)
    setSeen(true)
    setPlaying(true)
  }
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(
      () => {
        setCursor(cursor + 1)
        if (cursor + 1 === end) setPlaying(false)
      },
      cursor === 0 ? 850 : 2200,
    )
    return () => window.clearTimeout(id)
  }, [playing, cursor, end])
  useLayoutEffect(() => {
    const text = translate(lang)
    document.title = 'DLM — ' + title(text)
    document.querySelector('meta[name="description"]')?.setAttribute('content', question(text))
    document.documentElement.lang = lang
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    history.replaceState(history.state, '', url)
  }, [lang])

  return (
    <main>
      <div className="language-switch" role="group" aria-label={t('Dil', 'Language')}>
        {(['tr', 'en'] as const).map((l) => (
          <button key={l} lang={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
            {l.toUpperCase()}
          </button>
        ))}
      </div>
      <header>
        <div>
          <h1>{title(t)}</h1>
          <p>{question(t)}</p>
        </div>
        <Display />
      </header>
      <div className="instrument">
        <Evidence t={t} settings={settings} change={change} />
        <Options t={t} settings={settings} change={change} guess={guess} predict={setGuess} locked={seen} />
        <div className="columns decoders">
          <Decoder t={t} masked={false} trace={left} prompt={prompt} idle={cursor >= ar.length} />
          <Decoder t={t} masked trace={right} prompt={prompt} idle={cursor >= diff.length} />
        </div>
        <div className="sr-only" role="status" aria-atomic="true">
          {t('Kare', 'Frame')} {cursor}. {method(t, false)}. {pairText(left.at(-1)!.pair)}.{' '}
          {explanation(t, measure(left, prompt), false)} {method(t, true)}. {pairText(r.current.pair)}.{' '}
          {explanation(t, r, true)}
        </div>
        <Transport
          t={t}
          cursor={cursor}
          end={end}
          playing={playing}
          seek={seek}
          toggle={toggle}
          reset={reset}
          compare={() => {
            seek(end)
            requestAnimationFrame(() =>
              document.getElementById('comparison')?.scrollIntoView({ block: 'nearest' }),
            )
          }}
        />
        {first && guess && (
          <p className="feedback" role="status">
            {guess === first
              ? t('Doğru tahmin.', 'Correct prediction.')
              : t('Tahminin farklıydı.', 'Your prediction differed.')}{' '}
            {t('İlk difüzyon çifti', 'First diffusion pair')} · {first}
          </p>
        )}
      </div>
      {cursor === end && <Comparison t={t} left={left} right={right} prompt={prompt} />}
      <Lesson lang={lang} t={t} left={left} right={right} prompt={prompt} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
