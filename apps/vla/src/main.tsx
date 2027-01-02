import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowLeftRight,
  ArrowRight,
  Camera,
  MessageSquare,
  RotateCcw,
  Scan,
  Square,
  Undo2,
} from 'lucide-react'
import { CameraView } from './Camera'
import { Comparison } from './Comparison'
import { Guide, Links } from './Guide'
import { actionText, instruction, name, observation, title } from './copy'
import type { Lang } from './copy'
import { advance, scene, score, start } from './experiment'
import type { Mask } from './experiment'
import { decide, finished, last } from './policy'
import type { Action, Task } from './policy'
import './style.css'

function trial(task: Task = 'discharge', mask: Mask = 'clear', swapped = false) {
  const world = scene(mask, swapped)
  return { world, swapped, log: start(world, task) }
}

function ManualReading({ lang, submit }: { lang: Lang; submit: (a: Action) => void }) {
  const tr = lang === 'tr'
  return (
    <details className="manual">
      <summary>{tr ? 'Kendi okumamı gir' : 'Enter my own reading'}</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const bar = Number(String(new FormData(e.currentTarget).get('bar')).replace(',', '.'))
          submit({ kind: 'read', bar })
        }}
      >
        <label>
          {tr ? 'Değer (bar)' : 'Value (bar)'}
          <input
            type="text"
            name="bar"
            inputMode="decimal"
            pattern="(?:[0-3]([.,][0-9])?|4([.,]0)?)"
            placeholder="0–4"
            title={
              tr ? '0 ile 4 arasında, en çok bir ondalık basamak' : '0 to 4 with at most one decimal place'
            }
            required
          />
        </label>
        <button>{tr ? 'Kaydet' : 'Record'}</button>
      </form>
    </details>
  )
}

function Lab() {
  const [lang, setLang] = useState<Lang>(
    new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'tr',
  )
  const [run, setRun] = useState(() => trial())
  const { world, swapped, log } = run
  const { mask } = world
  const step = last(log)
  const { frame, task } = step
  const done = finished(log)
  const choice = decide(log)
  const asking = step.action.kind === 'ask'
  const tr = lang === 'tr'
  const reply = useRef<HTMLButtonElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const result = score(world, log)

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = title(lang)
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    history.replaceState(history.state, '', url)
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        tr
          ? 'Sanal denetim robotunun kamerasıyla P-101’in manometrelerini incele. İki karar yaklaşımını aynı sentetik sahnede karşılaştır.'
          : 'Inspect the P-101 gauges through a virtual robot camera. Compare two decision strategies on the same synthetic scene.',
      )
  }, [lang, tr])

  // A touch on the primary action can follow a scroll past the camera.
  // Bring the changed view back while keeping the next action on screen.
  useEffect(() => {
    if (log.length === 1 || (step.action.kind !== 'zoom' && step.action.kind !== 'look')) return
    const top = viewport.current?.getBoundingClientRect().top
    const bottom = primary.current?.getBoundingClientRect().bottom
    if (top === undefined || bottom === undefined || top >= 0 || window.innerWidth > 950) return
    const shift = Math.max(top - 4, bottom - window.innerHeight + 6)
    if (shift < 0)
      window.scrollBy({
        top: shift,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      })
  }, [log, step])

  function act(action: Action) {
    setRun({ ...run, log: advance(world, log, action) })
    if (action.kind === 'ask') reply.current?.focus({ preventScroll: true })
  }
  function choose(next: Task) {
    if (asking && next !== 'unspecified') act({ kind: 'clarify', port: next })
    else if (next !== task) setRun(trial(next, mask, swapped))
  }
  function undo() {
    if (log.length > 1) setRun({ ...run, log: log.slice(0, -1) })
  }
  const retry = () => setRun(trial(task, mask, swapped))
  const say = observation(log, result, lang)
  return (
    <main>
      <header>
        <div>
          <h1>{tr ? 'P-101 denetimi' : 'P-101 inspection'}</h1>
          <p>
            {tr
              ? 'Bir robot gördüğünü, söyleneni ve yapabileceği hareketleri nasıl birleştirir?'
              : 'How does a robot connect what it sees, what you ask and what it can do?'}
          </p>
        </div>
        <div className="header-actions">
          <Guide lang={lang} />
          <button title={tr ? 'Sıfırla' : 'Reset'} onClick={() => setRun(trial())}>
            <RotateCcw />
            <span>{tr ? 'Sıfırla' : 'Reset'}</span>
          </button>
          <label className="lang">
            <select
              aria-label={tr ? 'Dil' : 'Language'}
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
            >
              <option value="tr">TR</option>
              <option value="en">EN</option>
            </select>
          </label>
        </div>
      </header>
      <div className="workspace" ref={viewport}>
        <section className="viewer" aria-label={tr ? 'Sanal robot kamerası' : 'Virtual robot camera'}>
          <CameraView
            world={world}
            step={step}
            lang={lang}
            onMark={
              done || asking || task === 'unspecified' ? undefined : (slot) => act({ kind: 'mark', slot })
            }
          />
          <div className="tools">
            <div className="angles">
              {(['front', 'side'] as const).map((camera) => (
                <button
                  key={camera}
                  aria-pressed={frame.camera === camera && !frame.close}
                  disabled={done || asking}
                  onClick={() => act({ kind: 'look', camera })}
                >
                  <Camera />
                  {camera === 'front' ? (tr ? 'Ön' : 'Front') : tr ? 'Yan' : 'Side'}
                </button>
              ))}
            </div>
            <button
              role="switch"
              aria-checked={mask !== 'clear'}
              onClick={() => setRun(trial(task, mask === 'clear' ? 'front' : 'clear', swapped))}
            >
              <span className="switch" />
              {tr ? 'Etiketleri gizle' : 'Hide labels'}
            </button>
            <button
              className="swap"
              aria-pressed={swapped}
              onClick={() => setRun(trial(task, mask, !swapped))}
            >
              <ArrowLeftRight />
              {tr ? 'Yer değiştir' : 'Swap gauges'}
            </button>
          </div>
          {mask !== 'clear' && (
            <label className="mask">
              <input
                type="checkbox"
                checked={mask === 'both'}
                onChange={() => setRun(trial(task, mask === 'front' ? 'both' : 'front', swapped))}
              />
              {tr ? 'Yan kamerada da etiketleri gizle' : 'Hide labels in the side view too'}
            </label>
          )}
        </section>
        <section className="console" aria-labelledby="task">
          <h2 id="task">
            <MessageSquare />
            {tr ? 'Talimat' : 'Instruction'}
          </h2>
          <p className="instruction">{instruction(task, lang)}</p>
          <div className="choices" role="group" aria-labelledby="task">
            {(['suction', 'discharge', 'unspecified'] as const).map((option) => (
              <button
                key={option}
                ref={option === 'suction' ? reply : null}
                aria-pressed={task === option}
                onClick={() => choose(option)}
              >
                {name(option, lang)}
              </button>
            ))}
          </div>
          <h2 className="observer">
            <Scan />
            {done ? (tr ? 'Deney sonucu' : 'Result') : tr ? 'Robotun gözlemi' : 'Robot observation'}
          </h2>
          <div role="status" aria-live="polite" aria-atomic="true">
            <p>{say}</p>
            {done && (
              <small>
                {tr ? 'Ek açı' : 'Extra views'} · {result.views}　{tr ? 'Yakınlaşma' : 'Zooms'} ·{' '}
                {result.zooms}
              </small>
            )}
          </div>
          <div className="actions">
            {choice?.kind === 'read' && (
              <ManualReading
                lang={lang}
                submit={(a) => {
                  act(a)
                  primary.current?.focus()
                }}
              />
            )}
            <button
              className="primary"
              ref={primary}
              disabled={asking}
              onClick={() => (choice ? act(choice) : retry())}
            >
              {choice
                ? actionText(choice, lang)
                : asking
                  ? tr
                    ? 'Yanıt bekleniyor'
                    : 'Awaiting reply'
                  : tr
                    ? 'Tekrar dene'
                    : 'Try again'}
              {done ? <RotateCcw /> : !asking && <ArrowRight />}
            </button>
            <div className="secondary">
              <button disabled={log.length === 1} onClick={undo}>
                <Undo2 />
                {tr ? 'Geri al' : 'Undo'}
              </button>
              <button disabled={done} onClick={() => act({ kind: 'stop' })}>
                <Square />
                {tr ? 'Dur' : 'Stop'}
              </button>
            </div>
          </div>
        </section>
      </div>
      <Comparison key={[mask, swapped, log[0].task, task].join('-')} log={log} world={world} lang={lang} />
      <Links lang={lang} />
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<Lab />)
