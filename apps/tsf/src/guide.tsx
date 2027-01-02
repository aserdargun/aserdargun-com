import { useRef, useState } from 'react'
import { BookOpen, X } from 'lucide-react'
import { copy, number, type Lang } from './copy'
import metadata from '../experiment/models.json' with { type: 'json' }
import { models, windowExercise, type Run, type Settings } from './experiment'

export function Guide({ run, settings: { lang, target, horizon } }: { run: Run; settings: Settings }) {
  const c = copy[lang]
  const dialog = useRef<HTMLDialogElement>(null)
  const [count, setCount] = useState(1)
  const exercise = windowExercise(run, count, target, horizon)
  return (
    <>
      <button className="action" onClick={() => dialog.current?.showModal()}>
        <BookOpen size={18} />
        {c.guide}
      </button>
      <dialog ref={dialog} aria-labelledby="guide-title">
        <div className="guide-head">
          <h2 id="guide-title">{c.title}</h2>
          <button aria-label={c.close} onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </div>
        {c.steps.map(([title, text], index) => (
          <section key={title}>
            <h3>
              <span>0{index + 1}</span> {title}
            </h3>
            <p>{text}</p>
          </section>
        ))}
        <section className="exercise">
          <h3>{c.exercise}</h3>
          <p>{c.exercisePrompt}</p>
          <label>
            {c.samples} · {count} (t = {21 - count}–20 s)
            <input
              type="range"
              min="1"
              max="21"
              value={count}
              onChange={(e) => setCount(e.target.valueAsNumber)}
            />
          </label>
          <p>
            {c[run.id]} · {c.run} {run.seed} · {c[target]} · {horizon} s
          </p>
          <output>
            {c.estimate} <b>{number(lang, exercise.value, 3)}</b> m³/h · MAE{' '}
            <b>{number(lang, exercise.error, 3)}</b> m³/h
          </output>
          <p>{c.separate}</p>
        </section>
        <button className="action" onClick={() => dialog.current?.close()}>
          {c.read}
        </button>
      </dialog>
    </>
  )
}

const repo = 'https://github.com/aserdargun/aserdargun-com/tree/'
export function Notes({ lang }: { lang: Lang }) {
  const c = copy[lang]
  const links = [
    'itl/' + (lang === 'en' ? '' : 'tr/'),
    'pdt/?lang=' + lang,
    'dtr/?lang=' + lang,
    'wfm/' + lang + '/',
    'evl/' + lang + '/',
  ]
  return (
    <footer>
      <details className="panel">
        <summary>{c.data}</summary>
        <p>{c.caveat}</p>
        <p>{c.calculation}</p>
        <p>{c.origin}</p>
        <ul className="model-files">
          {models.map((m) => {
            const { name, card, revision, file } = metadata[m]
            return (
              <li key={m}>
                <a href={card}>{name}</a>
                <a href={card + '/tree/' + revision}>
                  <code>{revision}</code>
                </a>
                <a href={'./p101/' + file} download>
                  {c[m]} {c.medians} (JSON)
                </a>
              </li>
            )
          })}
        </ul>
        <p>
          {c.research} <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a>
          {' · '}
          <a href="https://arxiv.org/abs/2511.11698">Liu et al. (2025), Moirai 2.0</a>
        </p>
        <div className="references">
          <a href="./p101/traces.json" download>
            {c.raw} (JSON)
          </a>
          <a href={repo + 'main/apps/tsf'}>{c.sources}</a>
          <a href={repo + '1ad42c862e602cbf0367fe74991099e20ec032fb/apps/dtr/src/engine'}>{c.engine}</a>
        </div>
      </details>
      <nav aria-label={c.related}>
        {links.map((path, i) => (
          <a key={path} href={'https://aserdargun.com/' + path}>
            <b>{path.slice(0, 3).toUpperCase()}</b> {c.links[i]} ↗
          </a>
        ))}
      </nav>
    </footer>
  )
}
