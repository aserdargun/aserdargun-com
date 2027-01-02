import { useRef, useState } from 'react'
import { BookOpen, X } from 'lucide-react'
import { copy, number, type Lang } from './copy'
import { windowExercise, type Run, type Settings } from './experiment'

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

const revision = 'b2a474ce261ca45f27a2113e01fc731cf34f9095'
const model = 'https://huggingface.co/amazon/chronos-bolt-tiny'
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
        <p>
          {c.origin}{' '}
          <a href={model + '/tree/' + revision}>
            <code>{revision}</code>
          </a>
        </p>
        <div className="references">
          <a href="./p101/traces.json" download>
            {c.raw} (JSON)
          </a>
          <a href="./p101/predictions.json" download>
            {c.medians} (JSON)
          </a>
          <a href={repo + 'main/apps/tsf'}>{c.sources}</a>
          <a href={model}>{c.model}</a>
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
