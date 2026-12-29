import { LabShell } from '@aserdargun/lab-ui'
import '@aserdargun/lab-ui/styles.css'
import { manifest, experiments, initialRoute } from './ils/catalog'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowRight,
  ArrowUpRight,
  Box,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import { LabEngine, type ModelId, type ScenarioId } from './core'
import { advancePlayback } from './core/playback'
import { Stage } from './ui/Stage'
import { Measurements } from './ui/Measurements'
import { ExperimentControls } from './ui/ExperimentControls'
import { AnalysisPanel, type AnalysisView } from './ui/AnalysisPanel'
import { TermHelp } from './education/TermHelp'
import { ConceptPanel } from './education/ConceptPanel'
import { Inspector } from './ui/Inspector'
import { worldModelSources } from './lessons/sources'
import { Timeline } from './ui/Timeline'
import { chapters, scenarioContent, type Lens } from './lessons/content'
import { say, type Locale } from './ui/i18n'
const route = initialRoute(window.location.search)
export default function App() {
  const [locale, setLocale] = useState<Locale>(() => {
    if (route.locale) return route.locale
    try {
      return localStorage.getItem('wml.locale') === 'tr' ? 'tr' : 'en'
    } catch {
      return 'en'
    }
  })
  const [engine, setEngine] = useState<LabEngine | null>(null),
    [error, setError] = useState('')
  const [revision, refresh] = useState(0),
    [playing, setPlaying] = useState(false)
  const [lens, setLens] = useState<Lens>('reality'),
    [model, setModel] = useState<ModelId>('dynamics'),
    [horizon, setHorizon] = useState(10)
  const [tab, setTab] = useState<'futures' | 'state' | 'learn'>('futures')
  const [showFov, setFov] = useState(false),
    [showLabels, setLabels] = useState(true),
    [cameraPreset, setCamera] = useState(0)
  const [lesson, setLesson] = useState<number | null>(route.lesson ? 0 : null),
    [message, setMessage] = useState<{ en: string; tr: string } | null>(null)
  const [analysisView, setAnalysisView] = useState<AnalysisView>('off')
  const [expandedStage, setExpandedStage] = useState(false)
  const [completed, setCompleted] = useState<Record<string, boolean>>({})
  useEffect(() => {
    let disposed = false
    let instance: LabEngine | undefined
    LabEngine.create(route.scenario)
      .then((e) => {
        instance = e
        if (disposed) e.dispose()
        else setEngine(e)
      })
      .catch((e) => setError(String(e)))
    return () => {
      disposed = true
      instance?.dispose()
    }
  }, [])
  useEffect(() => {
    document.documentElement.lang = locale
    document.title = say(locale, 'WML - World Model Laboratory', 'WML - Dünya Modeli Laboratuvarı')
    document.querySelector('meta[name="description"]')?.setAttribute('content', say(
      locale,
      'Explore observation, belief, prediction and planning in WFM’s interactive laboratory. Compare three hand-coded predictors against a simulated world.',
      'WFM’nin etkileşimli laboratuvarında gözlemi, inancı, tahmini ve planlamayı keşfet. Elle yazılmış üç tahmin modelini simüle edilen dünyayla karşılaştır.',
    ))
    try {
      localStorage.setItem('wml.locale', locale)
    } catch {
      /* Preferences are optional. */
    }
  }, [locale])
  useEffect(() => {
    if (!engine || !playing) return
    let id = 0,
      last = performance.now(),
      accumulator = 0,
      lastUi = 0
    const frame = (now: number) => {
      const delta = (now - last) / 1000
      last = now
      if (playing) {
        accumulator = advancePlayback(engine, delta, accumulator)
        if (engine.state.success || engine.state.time >= 18) setPlaying(false)
      }
      if (now - lastUi > 100) {
        refresh((n) => n + 1)
        lastUi = now
      }
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [engine, playing])
  const touch = useCallback(() => refresh((n) => n + 1), [])
  const switchLens = (next: Lens) => {
    setLens(next)
    if (next === 'belief' || next === 'observation') setTab('state')
    if (next === 'imagination') setTab('futures')
  }
  const reset = (id?: ScenarioId) => {
    if (!engine) return
    setPlaying(false)
    engine.reset(id)
    setAnalysisView('off')
    setCompleted({})
    setError('')
    setMessage(null)
    touch()
  }
  const predict = () => {
    if (!engine) return
    setPlaying(false)
    try {
      engine.predict(model, horizon)
      setAnalysisView('off')
      switchLens('imagination')
      setCompleted((c) => ({ ...c, predict: engine.predictions.some(p => p.samples.length > 0) }))
      setMessage({ en: 'Prediction saved. Reality has not advanced.', tr: 'Tahmin kaydedildi. Gerçeklik ilerlemedi.' })
      touch()
    } catch (e) {
      setError(String(e))
    }
  }
  const plan = () => {
    if (!engine) return
    setPlaying(false)
    try {
      engine.plan(model, horizon)
      setAnalysisView('off')
      switchLens('imagination')
      const hasForecast = engine.predictions.some(p => p.samples.length > 0)
      setCompleted((c) => ({ ...c, plan: hasForecast, predict: hasForecast }))
      setMessage({ en: 'Four futures evaluated. Select a route, then Act.', tr: 'Dört gelecek değerlendirildi. Bir rota seç, ardından Uygula.' })
      touch()
    } catch (e) {
      setError(String(e))
    }
  }
  const act = () => {
    if (!engine || !engine.canAct) return
    engine.act()
    setPlaying(true)
    setCompleted((c) => ({ ...c, act: true }))
    setMessage({ en: 'Action is executing in the physics world.', tr: 'Eylem fizik dünyasında yürütülüyor.' })
    touch()
  }
  const rewind = (i: number) => {
    if (!engine) return
    setPlaying(false)
    engine.rewind(i)
    setMessage({ en: 'Physics, controller and belief restored. Branch to try another action.', tr: 'Fizik, denetleyici ve inanç geri yüklendi. Başka eylem için dal oluştur.' })
    touch()
  }
  const fork = () => {
    if (!engine) return
    setPlaying(false)
    engine.fork()
    setMessage({ en: 'A new branch begins here. The previous trajectory is preserved as a dotted trace.', tr: 'Buradan yeni bir dal başlıyor. Önceki yörünge noktalı iz olarak korundu.' })
    touch()
  }
  const startLesson = () => {
    reset('planning')
    setLesson(0)
    switchLens('reality')
  }
  const guide = chapters(locale),
    chapter = lesson === null ? null : guide[lesson]
  const changeChapter = (index: number) => {
    setLesson(index)
    switchLens(guide[index].lens)
  }
  const done =
    chapter?.task === 'view' ||
    (completed[chapter?.task ?? ''] ?? false) ||
    (chapter?.task === 'error' && (engine?.metrics.comparedSamples || 0) > 10)
  const scenarios = scenarioContent(locale),
    scenario =
      scenarios.find((s) => s.id === engine?.state.scenario) || scenarios[0]
  if (!engine)
    return (
      <div className="boot">
        <span className="brand-symbol">
          <Box />
        </span>
        <h1>World Model Laboratory</h1>
        <p>
          {error ||
            say(
              locale,
              'Preparing the physics laboratory…',
              'Fizik laboratuvarı hazırlanıyor…',
            )}
        </p>
        {error && (
          <button onClick={() => location.reload()}>
            {say(locale, 'Retry', 'Tekrar dene')}
          </button>
        )}
      </div>
    )
  return (
    <div className="app-shell">
      <a className="skip-link" href="#laboratory">
        {say(locale, 'Skip to laboratory', 'Laboratuvara geç')}
      </a>
      <header className="site-header">
        <a href="./" className="brand" aria-label="WML — World Model Laboratory">
          <span className="brand-symbol">
            <Box size={23} />
          </span>
          <b>WML</b>
          <span className="brand-name">
            World Model
            <br />
            Laboratory
          </span>
        </a>
        <nav aria-label={say(locale, 'Primary navigation', 'Ana gezinme')}>
          <button
            className={lesson === null ? 'nav-active' : ''}
            onClick={() => setLesson(null)}
          >
            {say(locale, 'Laboratory', 'Laboratuvar')}
          </button>
          <button
            className={lesson !== null ? 'nav-active' : ''}
            onClick={startLesson}
          >
            {manifest.lessons![0].title[locale]}
            <span className="nav-dot" />
          </button>
        </nav>
        <div className="header-end">
          <a
            className="wfm-link"
            href={`https://wfm.aserdargun.com/${locale}/`}
            target="_blank"
            rel="noreferrer"
          >
            WFM <span>{say(locale, 'Research', 'Araştırma')}</span>
            <ArrowUpRight size={14} />
          </a>
          <button
            className="locale"
            onClick={() => setLocale(locale === 'en' ? 'tr' : 'en')}
            aria-label={locale === 'en' ? 'Türkçeye geç' : 'Switch to English'}
          >
            {locale === 'en' ? 'TR' : 'EN'}
          </button>
        </div>
      </header>
      <div className="workspace">
        <aside className="experiment-rail">
          <div className="rail-heading">
            {say(locale, 'THE MICROVERSE', 'MİKRO EVREN')}
          </div>
          <div className="experiment-links">
            {scenarios.map((s) => (
              <button
                key={s.id}
                className={scenario.id === s.id ? 'active' : ''}
                onClick={() => {
                  reset(s.id)
                  setLesson(null)
                  switchLens(s.id === 'occlusion' ? 'observation' : 'reality')
                  setTab(s.id === 'occlusion' ? 'state' : 'futures')
                }}
              >
                <span>{s.n}</span>
                <div>
                  <strong>{s.name}</strong>
                  <small>{s.concept}</small>
                </div>
                <ArrowRight size={14} />
              </button>
            ))}
          </div>
          <div className="rail-bottom">
            <span className="orbit-mark" aria-hidden="true">
              ◎
            </span>
            <p>
              {say(locale, 'World model', 'Dünya modeli')}
              <br />
              <b>≠ {say(locale, 'world.', 'dünya.')}</b>
            </p>
            <span>
              {say(
                locale,
                'A small world for big ideas.',
                'Büyük fikirler için küçük bir dünya.',
              )}
            </span>
            <button onClick={startLesson}>
              {say(locale, 'Take the guided tour', 'Rehberli tura başla')}
              <ArrowRight size={14} />
            </button>
          </div>
        </aside>
        <main id="laboratory" className="laboratory">
          <div className="intro">
            <div>
              <h1>{scenario.title}</h1>
              <p>{scenario.description}</p>
            </div>
            <div className="experiment-number">
              {say(locale, 'EXPERIMENT', 'DENEY')}
              <b>
                {scenario.n}
                <span>/ 04</span>
              </b>
            </div>
          </div>
          {chapter && (
            <section className="guided">
              <div className="guided-progress">
                {String((lesson || 0) + 1).padStart(2, '0')}
                <span>/10</span>
              </div>
              <div className="guided-copy">
                <strong>{chapter.title}</strong>
                <p>{chapter.text}</p>
                {!done && (
                  <span>
                    {say(
                      locale,
                      'Complete the action to continue.',
                      'Devam etmek için eylemi tamamla.',
                    )}
                  </span>
                )}
                {lesson === 9 && (
                  <b className="guide-finish">
                    {manifest.tagline[locale]}
                  </b>
                )}
              </div>
              <div className="guided-controls">
                <button
                  disabled={lesson === 0}
                  onClick={() => changeChapter((lesson || 0) - 1)}
                  aria-label={say(locale, 'Previous chapter', 'Önceki bölüm')}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  disabled={!done}
                  onClick={() =>
                    lesson === 9
                      ? setLesson(null)
                      : changeChapter((lesson || 0) + 1)
                  }
                  aria-label={say(locale, 'Next chapter', 'Sonraki bölüm')}
                >
                  {lesson === 9 ? <CheckIcon /> : <ChevronRight size={18} />}
                </button>
                <button
                  onClick={() => setLesson(null)}
                  aria-label={say(locale, 'Close guide', 'Rehberi kapat')}
                >
                  <X size={17} />
                </button>
              </div>
            </section>
          )}
          <div className={`lab-grid${expandedStage ? ' expanded-stage' : ''}`}>
            <div className="stage-column">
              <Stage
                engine={engine}
                locale={locale}
                lens={lens}
                switchLens={switchLens}
                showFov={showFov}
                setFov={setFov}
                showLabels={showLabels}
                setLabels={setLabels}
                cameraPreset={cameraPreset}
                setCamera={setCamera}
                revision={revision}
                analysisView={analysisView}
                playing={playing}
                expanded={expandedStage}
                onExpand={() => setExpandedStage((v) => !v)}
                onSelectAction={(action) => {
                  engine.selectAction(action)
                  touch()
                }}
              />
              <div className="action-strip">
                <div className="model-select">
                  <label htmlFor="model">
                    {say(locale, 'WORLD MODEL', 'DÜNYA MODELİ')}
                    <TermHelp id="worldModel" locale={locale} />
                  </label>
                  <select
                    id="model"
                    value={model}
                    onChange={(e) => {
                      setModel(e.target.value as ModelId)
                      setMessage({ en: 'Model changed. Generate a new prediction to compare.', tr: 'Model değişti. Karşılaştırmak için yeni tahmin üret.' })
                    }}
                  >
                    <option value="dynamics">
                      {say(locale, 'Simple dynamics', 'Basit dinamikler')}
                    </option>
                    <option value="constant">
                      {say(locale, 'Constant velocity', 'Sabit hız')}
                    </option>
                    <option value="biased">
                      {say(locale, 'Biased dynamics', 'Yanlı dinamikler')}
                    </option>
                  </select>
                </div>
                <button
                  className="button-secondary predict-button"
                  onClick={predict}
                >
                  {say(locale, 'Predict', 'Tahmin et')}
                </button>
                <button className="button-plan" onClick={plan}>
                  <Sparkles size={16} />
                  {say(locale, 'Plan', 'Planla')}
                </button>
                <button
                  className="button-act"
                  onClick={act}
                  disabled={!engine.canAct || playing}
                >
                  {say(locale, 'Act', 'Uygula')}
                  <ArrowRight size={16} />
                </button>
              </div>
              <div className="live-message" role="status">
                {error ||
                  (engine.state.success
                    ? say(
                        locale,
                        'Target reached. Rewind to compare another action.',
                        'Hedefe ulaşıldı. Başka eylemi karşılaştırmak için geri sar.',
                      )
                    : !playing && engine.predictions.length > 0 && !engine.canAct
                      ? say(
                          locale,
                          'The decision has changed. Predict or Plan again before acting; the saved forecast remains available for comparison.',
                          'Karar durumu değişti. Uygulamadan önce yeniden Tahmin et veya Planla; kayıtlı tahmin karşılaştırma için korunur.',
                        )
                    : playing
                      ? say(
                          locale,
                          'Simulated reality is running.',
                          'Simüle edilen gerçeklik ilerliyor.',
                        )
                      : engine.state.tick > 0
                        ? say(
                            locale,
                            'Paused. Inspect the evidence, or rewind to a decision point.',
                            'Duraklatıldı. Kanıtı incele veya bir karar noktasına geri sar.',
                          )
                        : message?.[locale]) ||
                  say(
                    locale,
                    'Start with Plan. Act executes a command; Play or Step advances the simulation.',
                    'Planla ile başla. Uygula bir komutu yürütür; Oynat veya Adımla simülasyonu ilerletir.',
                  )}
              </div>
              {(scenario.id === 'surprise' || scenario.id === 'occlusion') && (
                <button
                  className="surprise-button"
                  disabled={
                    scenario.id === 'occlusion' &&
                    engine.observation.visibleIds.includes('ball')
                  }
                  onClick={() => {
                    engine.surprise()
                    setMessage({ en: 'Unexpected impulse applied. The old prediction stays visible.', tr: 'Beklenmedik itki uygulandı. Eski tahmin görünür kalır.' })
                    touch()
                  }}
                >
                  <Zap size={17} />
                  {say(locale, 'Apply surprise impulse', 'Sürpriz itki uygula')}
                </button>
              )}
              <Timeline
                engine={engine}
                locale={locale}
                playing={playing}
                toggle={() => {
                  if (engine.state.time >= 18)
                    setMessage({ en: 'Rewind or reset to run again.', tr: 'Yeniden çalıştırmak için geri sar veya sıfırla.' })
                  else setPlaying(!playing)
                }}
                step={() => {
                  setPlaying(false)
                  engine.step(6)
                  touch()
                }}
                reset={() => reset()}
                rewind={rewind}
                fork={fork}
                switchBranch={(id) => {
                  setPlaying(false)
                  engine.switchBranch(id)
                  setMessage(null)
                  setAnalysisView(engine.analysis ? 'models' : 'off')
                  touch()
                }}
              />
            </div>
            <Inspector
              engine={engine}
              locale={locale}
              model={engine.predictions[0]?.model ?? model}
              choose={(a) => {
                engine.selectAction(a)
                touch()
              }}
              tab={tab}
              setTab={setTab}
              questions={scenario.questions}
              topic={scenario.topic}
            />
          </div>
          <Measurements engine={engine} locale={locale} />
          <AnalysisPanel
            engine={engine}
            locale={locale}
            view={analysisView}
            setView={(view) => {
              setAnalysisView(view)
              if (view !== 'off') switchLens('imagination')
            }}
            analyze={(spread, view) => {
              engine.analyze(spread)
              setAnalysisView(view)
              switchLens('imagination')
              touch()
            }}
          />
          <ExperimentControls
            engine={engine}
            locale={locale}
            horizon={horizon}
            setHorizon={setHorizon}
            setPlaying={setPlaying}
            touch={touch}
          />
          <LabShell manifest={manifest} experiment={experiments.find(e => e.id === scenario.id)!} locale={locale} />
          <section className="lab-sources" aria-labelledby="lab-sources-heading">
            <h2 id="lab-sources-heading">
              {say(locale, 'Where these ideas come from', 'Bu fikirler nereden geliyor')}
            </h2>
            <p className="lab-sources-boundary">
              {worldModelSources.boundary[locale]}
            </p>
            {worldModelSources.sources.map(source => (
              <article key={source.id}>
                <h3>
                  <a href={source.url} rel="noreferrer" target="_blank">
                    {source.title}
                  </a>
                </h3>
                <p className="lab-sources-published">
                  {source.published[locale]}
                </p>
                <p>{source.establishes[locale]}</p>
                <p className="lab-sources-differs">
                  {source.differs[locale]}
                </p>
              </article>
            ))}
            <p className="lab-sources-checked">
              {say(locale, 'Sources checked', 'Kaynaklar kontrol edildi')}{' '}
              {worldModelSources.checkedAt}
            </p>
          </section>
          <footer className="lab-footer">
            <div>
              <p>
                {say(
                  locale,
                  'Part of the aserdargun.com learning system. WFM connects research and evidence; WML lets you test ideas through simulation.',
                  'aserdargun.com öğrenme sisteminin parçası. WFM araştırma ve kanıtları bir araya getirir; WML fikirleri simülasyonla denemeni sağlar.',
                )}
              </p>
              <p>
                {say(
                  locale,
                  'WML uses simplified educational predictors, not learned foundation world models.',
                  'WML, öğrenilmiş temel dünya modelleri yerine basitleştirilmiş eğitsel tahmin modelleri kullanır.',
                )}
              </p>
              <span>{manifest.tagline[locale]}</span>
            </div>
            <nav aria-label={say(locale, 'Learning system links', 'Öğrenme sistemi bağlantıları')}>
              <a href={`https://aserdargun.com/${locale === 'tr' ? 'tr/' : ''}`} target="_blank" rel="noreferrer">
                aserdargun.com <ArrowUpRight size={14} />
              </a>
              <a href={`https://aserdargun.com/${locale === 'tr' ? 'tr/' : ''}applications/`} target="_blank" rel="noreferrer">
                {say(locale, 'Application map', 'Uygulama haritası')} <ArrowUpRight size={14} />
              </a>
            </nav>
          </footer>
        <ConceptPanel locale={locale} />
        </main>
      </div>
    </div>
  )
}
function CheckIcon() {
  return <span>✓</span>
}
