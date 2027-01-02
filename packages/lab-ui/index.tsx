import { useEffect, useRef, useState, StrictMode, type ReactNode, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  EyeOff,
  Globe,
  Search,
  X,
  type LucideIcon,
} from 'lucide-react'

export type T = (tr: string, en: string) => string
export type Question = {
  lead: string
  prompt: string
  options: string[]
  icons: LucideIcon[]
  correct: number
  why: string
}
export type Step = { name: string; title: string; icon: LucideIcon; copy: string[]; example: string }
export type Study = {
  year: number
  title: string
  authors: string
  link: string
  focus: string
  finding: string
  boundary: string
}
export type Lesson = {
  name: string
  subject?: string
  documentation?: boolean
  headline: [string, string]
  alt: string
  questions: Question[]
  intro: string[]
  steps: Step[]
  quiz: Question
  experiments: [string, string][]
  papers: Study[]
  glossary: [string, string][]
  related: [string, string][]
  limit: string
}
export type LabProps = { page: string; t: T }
export function Link({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="external" target="_blank" rel="noopener noreferrer" href={href}>
      {children}
      <ArrowUpRight />
    </a>
  )
}
export function Next({ to, children }: { to: string; children: ReactNode }) {
  return (
    <a className="primary" href={'#' + to}>
      {children}
      <ArrowRight />
    </a>
  )
}
export function Choices({
  title,
  index,
  items,
  choose,
}: {
  title: string
  index: number
  items: string[]
  choose: (n: number) => void
}) {
  return (
    <div className="segments" role="group" aria-label={title}>
      {items.map((item, i) => (
        <button type="button" key={i} aria-pressed={index === i} onClick={() => choose(i)}>
          {item}
        </button>
      ))}
    </div>
  )
}
export function Slider({
  label,
  value,
  min,
  max,
  unit = '',
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  unit?: string
  onChange: (n: number) => void
}) {
  return (
    <label className="lab-slider">
      <span>
        {label}
        <b>
          {value}
          {unit}
        </b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  )
}
export function Notebook({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="more">
      <summary>
        <ChevronRight />
        {title}
      </summary>
      <div className="reading">{children}</div>
    </details>
  )
}
function Answers({ q, answer, set }: { q: Question; answer: number | null; set: (n: number) => void }) {
  return (
    <div className="choices" role="group" aria-label={q.prompt}>
      {q.options.map((name, i) => {
        const Icon = q.icons[i]
        const correct = answer !== null && q.correct === i
        return (
          <button
            key={i}
            aria-pressed={i === answer}
            className={correct ? 'correct' : i === answer ? 'wrong' : ''}
            onClick={() => set(i)}
          >
            {Icon && <Icon aria-hidden="true" />}
            {name}
            {correct ? <Check /> : i === answer ? <X /> : null}
          </button>
        )
      })}
    </div>
  )
}
function Feedback({ q, answer, t }: { q: Question; answer: number | null; t: T }) {
  return (
    <div className="feedback" role="status">
      {answer !== null && (
        <p>
          <strong>
            {answer === q.correct ? t('Doğru.', 'Correct.') : t('Tekrar düşün.', 'Take another look.')}{' '}
            {q.options[q.correct]}.
          </strong>{' '}
          {q.why}
        </p>
      )}
    </div>
  )
}
function MapSteps({
  steps,
  active,
  go,
  t,
}: {
  steps: Step[]
  active: number
  go: (s: number) => void
  t: T
}) {
  return (
    <div className="lab-steps" role="group" aria-label={t('Ders adımları', 'Lesson steps')}>
      {steps.map(({ name, icon: Icon }, i) => (
        <button key={i} aria-pressed={i === active} onClick={() => go(i)}>
          <Icon />
          <span>{name}</span>
          {i < steps.length - 1 && <ArrowRight className="join" />}
        </button>
      ))}
    </div>
  )
}
function Lab({
  code,
  lesson,
  Demo,
}: {
  code: string
  lesson: (t: T) => Lesson
  Demo: ComponentType<LabProps>
}) {
  const [lang, setLang] = useState(() =>
    new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'tr',
  )
  const t: T = (tr, en) => (lang === 'en' ? en : tr)
  const d = lesson(t)
  const subject = d.subject ?? code.toUpperCase()
  const tabs = [
    ['explore', t('Keşfet', 'Explore')],
    ['guide', t('Nasıl çalışır?', 'How it works')],
    [d.experiments[0][0], t('Deneyler', 'Experiments')],
    ['research', d.documentation ? t('Kaynaklar', 'Sources') : t('Araştırmalar', 'Research')],
    ['glossary', t('Sözlük', 'Glossary')],
  ]
  const paths = [...tabs, ...d.experiments]
  const route = () => paths.find(([id]) => id === location.hash.slice(1))?.[0] ?? 'explore'
  const [page, show] = useState(route)
  const [level, setLevel] = useState(0)
  const [scene, select] = useState(0)
  const [answer, pick] = useState<number | null>(null)
  const [hint, setHint] = useState(false)
  const [step, go] = useState(0)
  const [check, respond] = useState<number | null>(null)
  const [term, search] = useState('')
  const [filter, choose] = useState(0)
  const [section, sectionName] =
    tabs[d.experiments.some(([slug]) => page === slug) ? 2 : tabs.findIndex(([id]) => id === page)]
  const main = useRef<HTMLElement>(null)
  const name = code.toUpperCase() + ' Lab'
  const assets = import.meta.env.BASE_URL
  useEffect(() => {
    function changed() {
      show(route())
      search('')
      choose(0)
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  useEffect(() => {
    document.documentElement.lang = lang
    document.title =
      name +
      ' · ' +
      (page === 'explore' ? d.name : (d.experiments.find(([slug]) => page === slug)?.[1] ?? sectionName))
    document.querySelector('meta[name=description]')?.setAttribute('content', d.intro[0])
    document
      .querySelector('link[rel=canonical]')
      ?.setAttribute('href', 'https://aserdargun.com/' + code + '/' + t('', '?lang=en'))
  }, [lang, page])
  const q = d.questions[scene]
  const move = (delta: number) => {
    select((scene + delta + d.questions.length) % d.questions.length)
    pick(null)
    setHint(false)
  }
  const levels = (
    <Choices
      title={t('Anlatım seviyesi', 'Explanation level')}
      items={[t('Başlangıç', 'Beginner'), t('Orta', 'Intermediate'), t('İleri', 'Advanced')]}
      index={level}
      choose={setLevel}
    />
  )
  const current = d.steps[step]
  const jump = (n: number) => {
    go(n)
    location.hash = 'guide'
  }
  const match = (v: string) => v.toLocaleLowerCase(lang).includes(term.trim().toLocaleLowerCase(lang))
  const filters = Array.from(new Set(d.papers.map((p) => p.focus)))
  const studies = d.papers.filter(
    (p) =>
      (!filter || p.focus === filters[filter - 1]) &&
      match([p.title, p.authors, p.year, p.finding, p.focus, p.boundary].join(' ')),
  )
  const words = d.glossary.filter((pair) => match(pair.join(' ')))
  const field = (
    <label className="search">
      <Search />
      <input
        type="search"
        aria-label={t('Ara', 'Search')}
        value={term}
        placeholder={
          section === 'research'
            ? d.documentation
              ? t('Kaynak veya konu ara', 'Search sources or topics')
              : t('Makale, konu veya yazar ara', 'Search papers, topics or authors')
            : t('Terim veya tanım ara', 'Find a term or definition')
        }
        onChange={(e) => search(e.target.value)}
      />
    </label>
  )
  const empty = (
    <p role="status">
      {t('Sonuç bulunamadı.', 'No matches.')}{' '}
      <button
        className="outline"
        onClick={() => {
          choose(0)
          search('')
        }}
      >
        {t('Aramayı temizle', 'Clear search')}
      </button>
    </p>
  )
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          main.current?.focus()
        }}
      >
        {t('İçeriğe geç', 'Skip to content')}
      </a>
      <header>
        <div className="wrap mast">
          <a className="brand" href="#explore">
            <img alt="" src={assets + 'mark.svg'} />
            {name}
          </a>
          <nav aria-label={t('Ana menü', 'Main menu')}>
            {tabs.map(([slug, label]) => (
              <a href={'#' + slug} key={slug} aria-current={section === slug ? 'page' : undefined}>
                {label}
              </a>
            ))}
          </nav>
          <div className="tools">
            <label className="lang">
              <Globe />
              <span>{lang.toUpperCase()}</span>
              <ChevronDown />
              <select
                aria-label={t('Dil', 'Language')}
                value={lang}
                onChange={(e) => {
                  const next = e.target.value
                  const url = new URL(location.href)
                  url.searchParams.set('lang', next)
                  history.replaceState(null, '', url)
                  setLang(next)
                  search('')
                }}
              >
                <option value="tr">Türkçe</option>
                <option value="en">English</option>
              </select>
            </label>
            <Link href={t('/tr/', '/')}>aserdargun.com</Link>
          </div>
        </div>
      </header>
      <main id="content" ref={main} tabIndex={-1} className="wrap">
        {page === 'explore' && (
          <>
            <section className="hero">
              <div className="intro">
                <div className="topic">{d.name}</div>
                <h1>
                  {d.headline[0]}
                  <em>{d.headline[1]}</em>
                </h1>
                <p>{q.lead}</p>
              </div>
              <div className="stage">
                <div className="picture">
                  <img
                    src={assets + 'lesson.webp'}
                    alt={d.alt}
                    width="1672"
                    height="941"
                    fetchPriority="high"
                  />
                  {(hint || answer !== null) && <div className="photo-label">{q.options[q.correct]}</div>}
                </div>
                <div className="imageTools">
                  <button
                    className="eye"
                    onClick={() => {
                      setHint(!hint)
                      pick(null)
                    }}
                  >
                    {hint ? <EyeOff /> : <Eye />}
                    {hint ? t('Yanıtı gizle', 'Hide answer') : t('Yanıtı göster', 'Reveal answer')}
                  </button>
                  <div className="arrows">
                    <button onClick={() => move(-1)} aria-label={t('Önceki soru', 'Previous question')}>
                      <ChevronLeft />
                    </button>
                    <span aria-live="polite">
                      {scene + 1} / {d.questions.length}
                    </span>
                    <button onClick={() => move(1)} aria-label={t('Sonraki soru', 'Next question')}>
                      <ChevronRight />
                    </button>
                  </div>
                </div>
                <div className="desktop-reply">
                  <Feedback q={q} t={t} answer={answer} />
                  {hint && (
                    <p className="note" role="status">
                      {q.why}
                    </p>
                  )}
                </div>
              </div>
              <div className="question">
                <h2>{q.prompt}</h2>
                <Answers
                  q={q}
                  answer={answer}
                  set={(i) => {
                    setHint(false)
                    pick(i)
                  }}
                />
                <div className="mobile-reply">
                  <Feedback q={q} t={t} answer={answer} />
                  {hint && (
                    <p className="note" role="status">
                      {q.why}
                    </p>
                  )}
                </div>
              </div>
            </section>
            <section className="definition">
              <div className="sectionTitle">
                <h2>{t(subject + ' nedir?', 'What is ' + subject + '?')}</h2>
                {levels}
              </div>
              <div className="lessonRow">
                <article aria-live="polite">
                  <p>
                    <strong>{d.name}.</strong> {d.intro[level]}
                  </p>
                </article>
                <MapSteps steps={d.steps} active={-1} go={jump} t={t} />
              </div>
              <div className="continue">
                <Next to="guide">{tabs[1][1]}</Next>
                <a href={'#' + tabs[2][0]}>{t('Deneylere geç', 'Try the experiments')}</a>
              </div>
              <p className="note">
                {t('Görsel bu ders için üretildi.', 'The illustration was generated for this lesson.')}{' '}
                {d.limit}
              </p>
            </section>
          </>
        )}
        {page === 'guide' && (
          <>
            <div className="sectionTitle">
              <h1>{sectionName}</h1>
              {levels}
            </div>
            <div className="rail">
              {d.steps.map((s, i) => (
                <button key={i} aria-pressed={step === i} onClick={() => go(i)}>
                  {i + 1}. {s.name}
                </button>
              ))}
            </div>
            <section className="two guide-content">
              <div aria-live="polite">
                <h2>{current.title}</h2>
                <p>{current.copy[level]}</p>
                {step < 3 ? (
                  <button className="primary" onClick={() => go(step + 1)}>
                    {d.steps[step + 1].name}
                    <ChevronRight />
                  </button>
                ) : (
                  <Next to={tabs[2][0]}>{tabs[2][1]}</Next>
                )}
              </div>
              <div className="lesson-example">
                <MapSteps steps={d.steps} active={step} go={go} t={t} />
                <p>{current.example}</p>
              </div>
            </section>
            <section className="quiz">
              <h3>{d.quiz.prompt}</h3>
              <Answers q={d.quiz} answer={check} set={respond} />
              <Feedback q={d.quiz} t={t} answer={check} />
            </section>
            <div className="continue">
              <Next to={tabs[2][0]}>{tabs[2][1]}</Next>
              <a href="#glossary">{tabs[4][1]}</a>
            </div>
          </>
        )}
        {section === tabs[2][0] && (
          <>
            <h1>{sectionName}</h1>
            <nav className="rail exp-nav" aria-label={sectionName}>
              {d.experiments.map(([path, label], i) => (
                <a key={path} href={'#' + path} aria-current={page === path ? 'page' : undefined}>
                  {i + 1}. {label}
                </a>
              ))}
            </nav>
            <Demo page={page} t={t} />
            <p className="note">{d.limit}</p>
            <div className="continue">
              <Next to="research">{tabs[3][1]}</Next>
              <a href="#guide">{tabs[1][1]}</a>
            </div>
          </>
        )}
        {section === 'research' && (
          <>
            <h1>{sectionName}</h1>
            <div className="filters">
              {field}
              <label className="select">
                <select
                  aria-label={t('Konu', 'Topic')}
                  value={filter}
                  onChange={(e) => choose(+e.target.value)}
                >
                  {[t('Tüm konular', 'All topics'), ...filters].map((f, i) => (
                    <option key={i} value={i}>
                      {f}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </label>
            </div>
            <p className="note" role="status">
              {studies.length} / {d.papers.length} ·{' '}
              {d.documentation
                ? t('Resmî belgeler ve sürüm notları.', 'Official documentation and release notes.')
                : t(
                    'Birincil kaynaklar. Ön baskılar hakem değerlendirmesinden geçmemiş olabilir.',
                    'Primary sources. Preprints may not have been peer reviewed.',
                  )}
            </p>
            {!studies.length && empty}
            {studies.map((p) => (
              <article className="paper lab-study" key={p.link}>
                <div>
                  <b>{p.year}</b> · {p.focus}
                </div>
                <div>
                  <h2>
                    <Link href={p.link}>{p.title}</Link>
                  </h2>
                  <p className="note">{p.authors}</p>
                  <p>{p.finding}</p>
                  <p>
                    <strong>{t('Sınır', 'Limit')} · </strong>
                    {p.boundary}
                  </p>
                </div>
              </article>
            ))}
            <div className="continue">
              <Next to="glossary">{tabs[4][1]}</Next>
            </div>
          </>
        )}
        {section === 'glossary' && (
          <>
            <h1>{sectionName}</h1>
            <div className="filters">{field}</div>
            {!words.length && empty}
            <dl className="terms">
              {words.map(([title, meaning], i) => (
                <div key={i}>
                  <dt>{title}</dt>
                  <dd>{meaning}</dd>
                </div>
              ))}
            </dl>
            <div className="continue">
              <Next to="explore">{tabs[0][1]}</Next>
            </div>
          </>
        )}
        <aside className="siblings">
          <strong>{t('Ağaçta devam et', 'Continue on the map')}</strong>
          {d.related.map(([href, title]) => (
            <a key={href} href={href}>
              {title}
              <ArrowUpRight />
            </a>
          ))}
        </aside>
      </main>
      <footer className="wrap">
        <span>{name} · Serdar Gündoğdu</span>
        <Link href={t('/tr/applications/', '/applications/')}>{t('Uygulamalar', 'Applications')}</Link>
        <Link href={'https://github.com/aserdargun/aserdargun-com/tree/main/apps/' + code}>GitHub</Link>
      </footer>
    </>
  )
}
export function start(code: string, lesson: (t: T) => Lesson, Demo: ComponentType<LabProps>) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Lab code={code} lesson={lesson} Demo={Demo} />
    </StrictMode>,
  )
}
