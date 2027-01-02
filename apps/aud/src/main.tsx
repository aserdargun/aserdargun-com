import { Activity, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Headphones, AudioLines, TrendingUp, EyeOff, ArrowRight } from 'lucide-react'
import { Language, useLanguage, type Lang } from './locale'
import { calibrate, type Trial } from './pump'
import { useTransport } from './player'
import { Voice } from './voice'
import { Blind, PumpLab, Errors } from './machine'
import { Notes } from './notes'
import './style.css'

const tabs = ['operator', 'pump', 'errors', 'blind'] as const
type Tab = (typeof tabs)[number]
const icons = [Headphones, AudioLines, TrendingUp, EyeOff]
const query = new URLSearchParams(location.search)
const initial = tabs.find((id) => id === query.get('step')) ?? 'operator'

function Lab({ change }: { change: (lang: Lang) => void }) {
  const { lang, t } = useLanguage()
  const [tab, switchTab] = useState<Tab>(initial)
  const [visited, visit] = useState<Set<Tab>>(() => new Set([initial]))
  const [trial, setTrial] = useState<Trial>({ seed: 103, room: 'quiet', pulses: true })
  const [threshold, setThreshold] = useState(2)
  const [baseline] = useState(calibrate)
  const deck = useTransport()
  const title = 'AUD — ' + t('Ses Zekâsı Laboratuvarı', 'Audio Intelligence Lab')
  const question = t(
    'P-101 pompasında yeni bir ses var. Titreşim kaydı da değişti mi?',
    'The P-101 pump sounds different. Has the vibration signal changed too?',
  )
  const names = {
    operator: t('Operatör', 'Operator'),
    pump: t('Pompa', 'Pump'),
    errors: t('Hata testi', 'Error test'),
    blind: t('Kör vardiya', 'Blind shift'),
  }
  const next = tabs[(tabs.indexOf(tab) + 1) % tabs.length]
  function go(id: Tab, focus = false) {
    deck.stop()
    switchTab(id)
    if (!visited.has(id)) visit(new Set([...visited, id]))
    if (focus) {
      document.getElementById('tab-' + id)?.focus({ preventScroll: true })
      document.querySelector('.tabs')?.scrollIntoView({ block: 'start' })
    }
  }
  useEffect(() => {
    const url = new URL(location.href)
    url.searchParams.set('lang', lang)
    if (tab === 'operator') url.searchParams.delete('step')
    else url.searchParams.set('step', tab)
    history.replaceState(null, '', url)
    document.documentElement.lang = lang
    document.title = title
    document.querySelector('meta[name="description"]')?.setAttribute('content', title + ' · ' + question)
  }, [lang, title, question, tab])
  const common = { deck, baseline, threshold }
  return (
    <main>
      {deck.element}
      <div className="local">
        <b>{title}</b>
        <div className="lang-switch" role="group" aria-label={t('Dil', 'Language')}>
          {(['tr', 'en'] as const).map((l) => (
            <button
              key={l}
              lang={l}
              aria-pressed={l === lang}
              onClick={() => {
                deck.stop()
                change(l)
              }}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
      <header>
        <h1>{t('Bir vardiya, iki sinyal.', 'One shift, two signals.')}</h1>
        <Notes onOpen={deck.stop} />
        <p>{question}</p>
      </header>
      <nav className="tabs" aria-label={t('Deneyler', 'Experiments')}>
        {tabs.map((id, i) => {
          const Icon = icons[i]
          return (
            <button
              key={id}
              id={'tab-' + id}
              aria-current={id === tab ? 'step' : undefined}
              onClick={() => go(id)}
            >
              <Icon />
              {names[id]}
            </button>
          )
        })}
      </nav>
      {tabs.map(
        (id) =>
          visited.has(id) && (
            <Activity key={id} mode={id === tab ? 'visible' : 'hidden'}>
              {id === 'operator' ? (
                <Voice deck={deck} />
              ) : id === 'pump' ? (
                <PumpLab {...common} trial={trial} change={setTrial} />
              ) : id === 'errors' ? (
                <Errors
                  threshold={threshold}
                  baseline={baseline}
                  setThreshold={setThreshold}
                  open={(v) => {
                    setTrial(v)
                    go('pump', true)
                  }}
                />
              ) : (
                <Blind {...common} />
              )}
            </Activity>
          ),
      )}
      <footer>
        <p>
          {t(
            'Kurgusal vardiya ve sentetik sinyaller. Arıza tanısı, saha doğrulaması, tesis bağlantısı veya komut yok.',
            'Fictional shift and synthetic signals. No fault diagnosis, field validation, plant connection or commands.',
          )}
        </p>
        <button onClick={() => go(next, true)}>
          {names[next]}
          <ArrowRight />
        </button>
      </footer>
    </main>
  )
}
function App() {
  const [lang, change] = useState<Lang>(query.get('lang') === 'tr' ? 'tr' : 'en')
  return (
    <Language.Provider value={lang}>
      <Lab change={change} />
    </Language.Provider>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
