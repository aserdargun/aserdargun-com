import { useEffect, useState } from 'react'
import { localeFromSearch } from '../core/archive'
import type { Locale } from '../core/types'
import { LocaleToggle } from './Panels'
import { copy } from './copy'

export function writeLanguage(next: Locale) {
  const url = new URL(window.location.href)
  url.searchParams.set('lang', next)
  window.history.replaceState(window.history.state, '', url)
}

// This exercise has no SessionRecord, credits, customer data or archive actions.
export function ExampleLesson({ locale, expanded = false }: { locale: Locale; expanded?: boolean }) {
  const t = copy.lesson
  const [vote, setVote] = useState<boolean | null>(null)
  const [reply, setReply] = useState<'evidence' | 'majority' | null>(null)
  const changed = reply === 'evidence'
  const seats = [t.a, t.b, t.c]
  const total = seats.length
  const support = total - 1 + Number(changed)

  return (
    <details className="ag-lesson" open={expanded} data-testid="example">
      <summary>
        <span>{t.invitation[locale]}</span>
        <strong>{t.question[locale]}</strong>
      </summary>
      <div className="ag-lesson-body">
        <p className="ag-muted">{t.disclosure[locale]}</p>
        <div className="ag-eyebrow">{t.steps[locale]}</div>
        <p>{t.vote[locale]}</p>
        <div className="ag-choices">
          {[true, false].map((choice) => (
            <button key={String(choice)} type="button" aria-pressed={vote === choice}
              onClick={() => { setVote(choice); setReply(null) }}>
              {(choice ? t.yes : t.no)[locale]}
            </button>
          ))}
        </div>
        {vote !== null && <>
          <p role="status">{(vote ? t.align : t.dissent)[locale]} {t.observer[locale]}</p>
          <div className="ag-voices">
            {seats.map((seat, i) => (
              <div key={seat.en} className={i === 2 ? 'opposed' : ''}>
                <strong>{'ABC'[i]} · {(i === 2 ? t.no : t.yes)[locale]}</strong>
                <p>{seat[locale]}</p>
              </div>
            ))}
          </div>
          <p>{t.reply[locale]}</p>
          <div className="ag-choices">
            {(['majority', 'evidence'] as const).map((key) => (
              <button key={key} type="button" data-testid={'reply-' + key}
                aria-pressed={reply === key} onClick={() => setReply(key)}>
                {t[key][locale]}
              </button>
            ))}
          </div>
        </>}
        {reply && <>
          <div role="status" data-testid="lesson-result">
            <div className="ag-counts">
              {[total - 1, support].map((count, step) => (
                <div key={step}>
                  <span>{(step ? t.after : t.before)[locale]} · <b>{count}/{total}</b></span>
                  <meter min={0} max={total} value={count} aria-label={(step ? t.after : t.before)[locale]} />
                </div>
              ))}
            </div>
            <p><strong>{(changed ? t.moved : t.held)[locale]}</strong></p>
          </div>
          <p>{t.insight[locale]}</p>
          <details><summary>{t.advanced[locale]}</summary><p>{t.rule[locale]}</p></details>
          <button type="button" onClick={() => { setVote(null); setReply(null) }}>{t.again[locale]}</button>
        </>}
      </div>
    </details>
  )
}

// A shareable exercise that never mounts the live panel or its network effects.
export function ExamplePage() {
  const [locale, setLocale] = useState(() => localeFromSearch(window.location.search))
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  return (
    <main className="ag">
      <header className="ag-head">
        <h1>{copy.title[locale]}</h1>
        <LocaleToggle locale={locale} onChange={(next) => { writeLanguage(next); setLocale(next) }} />
      </header>
      <ExampleLesson locale={locale} expanded />
      <footer className="ag-foot">
        <a href={'?lang=' + locale}>{copy.lesson.live[locale]}</a>
        <a href={locale === 'tr' ? 'https://aserdargun.com/tr/' : 'https://aserdargun.com/'}>{copy.backToPortfolio[locale]}</a>
      </footer>
    </main>
  )
}
