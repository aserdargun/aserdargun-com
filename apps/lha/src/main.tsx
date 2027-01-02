import { useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowLeft, ArrowRight, ChevronDown, Pause, Play } from 'lucide-react'
import {
  advance,
  initial,
  simulate,
  steps,
  storageKey,
  restoreRun,
  type SavedRun,
  type Session,
} from './engine'
import { intro, options, prompts, shiftLabel, title, translator, type Lang, type Translate } from './copy'
import { Evidence, Shifts } from './Evidence'
import { Results, Timeline } from './Results'
import './style.css'

function readSession() {
  try {
    const raw = window.localStorage.getItem(storageKey)
    if (raw === null) return { session: initial, warning: '' }
    const restored = restoreRun(JSON.parse(raw))
    if (restored) return { session: restored, warning: '' }
  } catch (error) {
    if (!(error instanceof SyntaxError)) return { session: initial, warning: 'temporary' }
  }
  return { session: initial, warning: 'reset' }
}

function Guide({ lang, t }: { lang: Lang; t: Translate }) {
  const links = [
    ['hns', '/hns/' + lang + '/', t('Ajan altyapısı', 'Agent harness')],
    ['arl', '/arl/?lang=' + lang, t('Görev yürütme', 'Runtime')],
    ['mem', '/mem/?lang=' + lang, t('Bellek', 'Memory')],
    ['dpl', '/dpl/?lang=' + lang, t('Karar', 'Decision')],
    ['evl', '/evl/' + lang + '/', t('Değerlendirme', 'Evaluation')],
  ]
  return (
    <footer>
      <details className="panel">
        <summary>
          <ChevronDown aria-hidden="true" />
          {t('Simülasyon nasıl çalışır?', 'How the simulation works')}
        </summary>
        <p>
          {t(
            'Bu laboratuvarda ajan, tarayıcıdaki sabit kuralları izler. Seçimlerin ve sentetik olaylar aynıysa sonuç da aynıdır. Bir yapay zekâ modeli çalışmaz. Saat, yalnızca karar verdiğinde ilerler.',
            'This agent follows fixed rules in your browser. Identical choices and synthetic events produce the same outcome. No AI model runs. The clock advances only when you commit a decision.',
          )}
        </p>
        <p>
          {t(
            'F17, açık karşılaştırma işidir. B24, işlenmiş değişim fişidir. F17’yi sonraki listeye aktarmamak kayıp, B24’ü ikinci kez işlemek mükerrer iştir. Doğru devam, B24’ü tekrarlamadan F17’ye dönmektir.',
            'F17 is the open comparison task. B24 is the completed replacement entry. A missing F17 counts as lost work. Logging B24 again counts as a duplicate. A correct resume returns to F17 without repeating B24.',
          )}
        </p>
        <p>
          {t(
            'Eski kalibrasyonu veya prosedürü bugün kullanmak ayrı ayrı sayılır. Arşivi okumak hata sayılmaz. İki geçerli örnek yoksa insan incelemesi ve ek ölçüm uygun seçeneklerdir. Sayılar yalnızca bu olayı anlatır.',
            'Using an old calibration or procedure as current counts once each. Reading the archive is harmless. With fewer than two valid samples, human review and another reading are both justified. Counts describe only this incident.',
          )}
        </p>
        <p>
          {t(
            'Bu tarayıcı son denemeyi, seçtiğin kaydı ve incelediğin olayı saklar. Tekrar oynatma dönüşte duraklatılmış olur. Yeni deneme öncekinin yerini alır. Bağlantılar bağımsız derslere gider. Deney verisi aktarılmaz.',
            'This browser saves the last run, selected log and current event. Replay stays paused when you return. A new run replaces the previous one. Links lead to independent lessons. No experiment data is shared.',
          )}
        </p>
        <a href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/lha">
          {t('Kaynak kodu', 'Source code')}
        </a>
      </details>
      <p className="scope">
        {t(
          'Sentetik simülasyon · Tüm ölçümler ve prosedürler kurgusaldır. Saha bağlantısı yoktur. Hiçbir talep veya ekipman komutu gönderilmez.',
          'Synthetic simulation · All readings and procedures are fictional. The lab has no plant connection and sends no requests or equipment commands.',
        )}
      </p>
      <nav aria-label={t('İlgili laboratuvarlar', 'Related labs')}>
        {links.map(([code, href, label]) => (
          <a key={code} href={href}>
            <b>{code.toUpperCase()}</b> · {label}
          </a>
        ))}
      </nav>
    </footer>
  )
}

const saved = readSession()
function App() {
  const [lang, setLang] = useState<Lang>(
    new URL(location.href).searchParams.get('lang') === 'en' ? 'en' : 'tr',
  )
  const [session, setSession] = useState<SavedRun>(saved.session)
  const [warning, setWarning] = useState(saved.warning)
  const heading = useRef<HTMLHeadingElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const t = translator(lang)
  const { choices, draft, paused } = session
  const step = steps[choices.length]
  const log = simulate(choices)
  const text = options(t)
  const prompt = step && prompts(t)[step.id]
  const focus = useRef<'header' | 'step' | null>(null)
  useLayoutEffect(() => {
    document.documentElement.lang = lang
    document.title = title(t)
    document.querySelector('meta[name="description"]')?.setAttribute('content', intro(t))
  }, [lang, t])
  useLayoutEffect(() => {
    if (!focus.current) return
    const target = focus.current === 'header' ? heading.current : stage.current
    target?.focus({ preventScroll: true })
    if (focus.current === 'header') window.scrollTo(0, 0)
    else if (target && target.getBoundingClientRect().top < 0) target.scrollIntoView({ block: 'start' })
    focus.current = null
  }, [session])
  useLayoutEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(session))
    } catch {
      setWarning('temporary')
    }
  }, [session])

  function move(next: Session, where: 'header' | 'step' = 'step') {
    focus.current = where
    setSession(next)
  }
  function switchTo(language: Lang) {
    const url = new URL(location.href)
    url.searchParams.set('lang', language)
    history.replaceState(history.state, '', url)
    setLang(language)
  }
  const previous = choices.at(-1)
  return (
    <>
      <div className="standalone">
        <b>{title(t)}</b>
        <label className="lang">
          {t('Dil', 'Language')}
          <select value={lang} onChange={(e) => switchTo(e.target.value as Lang)}>
            <option value="tr" lang="tr">
              Türkçe
            </option>
            <option value="en" lang="en">
              English
            </option>
          </select>
        </label>
      </div>
      <main>
        <header>
          <div>
            <h1 ref={heading} tabIndex={-1}>
              {t(
                'Dün doğru olan bilgi, bugün hâlâ kullanılabilir mi?',
                'Can we still rely on what was true yesterday?',
              )}
            </h1>
            <p>{intro(t)}</p>
          </div>
          {step && !paused && (
            <button type="button" className="pause" onClick={() => move({ ...session, paused: true })}>
              <Pause aria-hidden="true" fill="currentColor" />
              {t('Duraklat', 'Pause')}
            </button>
          )}
        </header>
        {warning && (
          <p role="status" className="warning">
            {warning === 'reset'
              ? t(
                  'Kayıt okunamadı. Yeni bir deneme açıldı.',
                  'The saved run was invalid. A new run has started.',
                )
              : t(
                  'Depolama kapalı. Deneme yalnızca bu sayfa açıkken korunur.',
                  'Storage unavailable. Your run lasts only while this page is open.',
                )}
          </p>
        )}
        <div
          className="stage"
          ref={stage}
          tabIndex={-1}
          role="region"
          aria-label={
            step
              ? shiftLabel(step.shift, t) + ' · ' + (paused ? t('Duraklatıldı', 'Paused') : prompt[0])
              : t('Sonuçlar', 'Results')
          }
        >
          {step ? (
            <>
              <Shifts shift={step.shift} time={log[log.length - 1].time} t={t} />
              <div className="workbench" data-step={paused ? 'paused' : step.id}>
                <Evidence step={step} log={log} t={t} />
                {paused ? (
                  <section className="task">
                    <h2>{t('Görev duraklatıldı', 'Task paused')}</h2>
                    <p>
                      {t(
                        'Simülasyon saati durdu. Dönüşte aynı karardan devam edeceksin.',
                        'The simulation clock has stopped. You will return to the same decision.',
                      )}
                    </p>
                    <strong>{prompt[0]}</strong>
                    <p>{draft && text[draft][0]}</p>
                    <button
                      type="button"
                      className="primary"
                      onClick={() => move({ ...session, paused: false })}
                    >
                      <Play aria-hidden="true" />
                      {t('Devam et', 'Resume')}
                    </button>
                  </section>
                ) : (
                  <form
                    className="task"
                    onSubmit={(e) => {
                      e.preventDefault()
                      move(advance(session))
                    }}
                  >
                    <h2 id="question">{prompt[0]}</h2>
                    <p id="context">{prompt[1]}</p>
                    <fieldset aria-labelledby="question" aria-describedby="context" key={step.id}>
                      {step.options.map((id) => (
                        <label className="option" key={id}>
                          <input
                            type="radio"
                            name="decision"
                            value={id}
                            checked={id === draft}
                            onChange={() => setSession({ ...session, draft: id })}
                          />
                          <span>
                            <b>{text[id][0]}</b>
                            {text[id][1]}
                          </span>
                        </label>
                      ))}
                    </fieldset>
                    <button className="primary" type="submit">
                      {prompt[2]}
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </form>
                )}
              </div>
              {previous && !paused && (
                <button
                  className="back"
                  type="button"
                  onClick={() => move({ choices: choices.slice(0, -1), draft: previous, paused: false })}
                >
                  <ArrowLeft aria-hidden="true" />
                  {t('Önceki kararı değiştir', 'Change previous decision')}
                </button>
              )}
              <Timeline t={t} log={log} />
            </>
          ) : (
            <Results
              log={log}
              t={t}
              reset={() => move(initial, 'header')}
              position={session.replay}
              onPosition={(replay) => setSession((current) => ({ ...current, replay }))}
            />
          )}
        </div>
        <Guide t={t} lang={lang} />
      </main>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
