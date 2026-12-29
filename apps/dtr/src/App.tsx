import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Download,
  ChevronDown,
  Activity,
  Unplug,
  Gauge,
  Radio,
  SlidersHorizontal,
  Scale,
} from 'lucide-react';
import { scenarios } from './engine/scenarios';
import {
  FORECAST_HORIZON,
  RUN_LIMIT,
  apply,
  clearPendingApproval,
  createRun,
  decide,
  experiment,
  exportReport,
  replayFrame,
  reviseModel,
  stepRun,
  updateSettings,
} from './engine/run';
import { isCurrent } from './engine/approval';
import type { Run, Scenario } from './engine/types';
import type { Language } from './i18n';
import { eventText, local, text as tx } from './i18n';
import { LabPanels } from './components/LabPanels';
import { Comparison } from './components/Comparison';
import { Outcome } from './components/Outcome';
import { Method } from './components/Method';
import { NumericInput } from './components/NumericInput';
const scenarioIcons = [Activity, SlidersHorizontal, Radio, Unplug, Gauge, Scale];
export default function App() {
  const [lang, setLang] = useState<Language>(() =>
      new URLSearchParams(window.location.search).get('lang') === 'tr' ? 'tr' : 'en',
    ),
    [tab, setTab] = useState('lab');
  const counter = useRef(1),
    [run, setRun] = useState(() => createRun(scenarios[0], 2026, 'run-1'));
  const [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [selected, setSelected] = useState('hold'),
    [truth, setTruth] = useState(false),
    [history, setHistory] = useState<number | null>(null),
    [notice, setNotice] = useState(''),
    [error, setError] = useState('');
  const [seed, setSeed] = useState(2026);
  const t = (tr: string, en: string) => tx(lang, tr, en);
  const execute = (operation: (r: Run) => Run, successNotice = '') => {
    setPlaying(false);
    setHistory(null);
    setError('');
    setNotice('');
    try {
      setRun(operation(run));
      setNotice(successNotice);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'invalid');
    }
  };
  const reset = (scenario: Scenario = run.scenario, newSeed = seed) => {
    setPlaying(false);
    setHistory(null);
    setSelected('hold');
    setNotice('');
    setError('');
    counter.current++;
    setRun(createRun(scenario, newSeed, `run-${counter.current}`));
  };
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (!playing) return;
    const runId = run.id;
    const timer = window.setInterval(
      () =>
        setRun((r) => {
          if (r.id !== runId) return r;
          if (r.plant.t >= RUN_LIMIT) {
            setPlaying(false);
            return r;
          }
          try {
            return stepRun(r);
          } catch (e) {
            setPlaying(false);
            setError(e instanceof Error ? e.message : 'invalid');
            return r;
          }
        }),
      1000 / speed,
    );
    return () => window.clearInterval(timer);
  }, [playing, speed, run.id]);
  const frame =
    history === null
      ? { t: run.plant.t, plant: run.plant, observation: run.observation, twin: run.twin }
      : replayFrame(run, history);
  const recommendation = run.activeRecommendation;
  const startExperiment = () => {
    execute(experiment, 'experiment');
  };
  const download = () => {
    const blob = new Blob([JSON.stringify(exportReport(run), null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dtr-${run.scenario.id}-${run.id}.json`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('export');
  };
  const noticeCopy: Record<string, string> = {
    experiment: t(
      'Üç alternatif hesaplandı. Aşağıdaki tabloda seçim yapabilirsiniz.',
      'Three alternatives computed. Choose a candidate in the table below.',
    ),
    approve: t(
      'Onay kaydedildi. Uygulamak için ayrı eylemi kullanın.',
      'Approval recorded. Use the separate action to apply.',
    ),
    reject: t(
      'Aday reddedildi. Süreç ayarı değişmedi.',
      'Candidate rejected. Plant setting unchanged.',
    ),
    apply: t(
      'Onaylı ayar simülasyona uygulandı. Sonuç penceresi başladı.',
      'Approved setting applied to simulation. Outcome window started.',
    ),
    export: t('Deney kaydı JSON olarak indirildi.', 'Experiment record downloaded as JSON.'),
    model: t(
      'Yeni model sürümü oluşturuldu; önceki öneri ve onay geçersiz.',
      'New model version created; previous recommendation and approval are stale.',
    ),
  };
  return (
    <>
      <a className="skip-link" href="#main">
        {t('İçeriğe geç', 'Skip to content')}
      </a>
      <header className="header">
        <a
          className="brand"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setTab('lab');
          }}
          aria-label="DTR — Digital Triplet Laboratory"
        >
          <span className="brand-mark">
            <i />
            <i />
            <i />
          </span>
          <strong>DTR</strong>
          <span className="brand-name">Digital Triplet Laboratory</span>
        </a>
        <nav aria-label={t('Ana gezinme', 'Main navigation')}>
          {[
            ['lab', t('Laboratuvar', 'Laboratory')],
            ['compare', t('Deney karşılaştırması', 'Experiment comparison')],
            ['method', t('Kavramlar ve yöntem', 'Concepts & method')],
          ].map(([key, label]) => (
            <button
              key={key}
              className={tab === key ? 'active' : ''}
              aria-current={tab === key ? 'page' : undefined}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="language" aria-label={t('Dil', 'Language')}>
          {(['tr', 'en'] as const).map((l) => (
            <button
              key={l}
              aria-pressed={lang === l}
              className={lang === l ? 'selected' : ''}
              onClick={() => setLang(l)}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </header>
      <main id="main">
        {tab === 'method' ? (
          <Method lang={lang} />
        ) : (
          <>
            <section className="intro">
              <div>
                <h1>{t('Gözlemden karara.', 'From observation to decision.')}</h1>
                <p>
                  {t(
                    'Sistemi gözlemle. İkizde dene. Kanıtla karar ver.',
                    'Observe the system. Test in the twin. Decide with evidence.',
                  )}
                </p>
              </div>
              <div className="intro-action">
                <span>
                  <i className="status-dot" />
                  {t(
                    'Tamamı sentetik · Tarayıcı içi simülasyon',
                    'All synthetic · In-browser simulation',
                  )}
                </span>
                <button
                  className="primary"
                  onClick={() => {
                    setTab('lab');
                    setHistory(null);
                    setPlaying(true);
                  }}
                  disabled={playing || run.plant.t >= RUN_LIMIT}
                >
                  {run.plant.t === 0
                    ? t('İlk deneyi başlat', 'Start your first experiment')
                    : t('Süreci sürdür', 'Continue simulation')}
                  <ArrowRight size={18} />
                </button>
              </div>
            </section>
            <section className="scenario-bar" aria-label={t('Senaryo seç', 'Choose a scenario')}>
              {scenarios.map((s, i) => {
                const Icon = scenarioIcons[i];
                return (
                  <button
                    key={s.id}
                    className={run.scenario.id === s.id ? 'selected' : ''}
                    aria-pressed={run.scenario.id === s.id}
                    onClick={() => {
                      reset(s);
                      setTab('lab');
                    }}
                  >
                    <span className="scenario-number">0{i + 1}</span>
                    <span>{local(lang, s.short)}</span>
                    <Icon size={18} />
                  </button>
                );
              })}
            </section>
            <details className="scenario-description" key={run.scenario.id}>
              <summary>
                <span>
                  <b>{local(lang, run.scenario.title)}</b>
                  <span>{local(lang, run.scenario.description)}</span>
                </span>
                <ChevronDown size={16} />
              </summary>
              <div>
                <p>
                  <b>{t('Mekanizma', 'Mechanism')}: </b>
                  {local(lang, run.scenario.mechanism)}
                </p>
                <p>
                  <b>{t('Beklenen gözlem', 'Expected observation')}: </b>
                  {local(lang, run.scenario.expected)}
                </p>
                <p>
                  {t(
                    'Bu senaryo açıklaması eğitim içindir; gizli olaylar ikize veya öneri motoruna aktarılmaz.',
                    'This scenario explanation is educational; hidden events are not passed to the twin or recommendation engine.',
                  )}
                </p>
              </div>
            </details>
            <section
              className="transport"
              aria-label={t('Simülasyon kontrolleri', 'Simulation controls')}
            >
              <button
                className="play-button"
                aria-label={playing ? t('Duraklat', 'Pause') : t('Oynat', 'Play')}
                disabled={history !== null || run.plant.t >= RUN_LIMIT}
                onClick={() => setPlaying((v) => !v)}
              >
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <output className="clock" data-testid="clock">
                t = {frame.t.toFixed(1)} s
              </output>
              <button
                className="secondary step"
                disabled={history !== null || run.plant.t >= RUN_LIMIT}
                onClick={() => execute((r) => stepRun(r))}
              >
                <StepForward size={15} />
                +1 s
              </button>
              <button className="secondary" onClick={() => reset()}>
                <RotateCcw size={14} />
                {t('Sıfırla', 'Reset')}
              </button>
              <div className="transport-divider" />
              <label className="playback-label">
                {t('Hız', 'Playback')}
                <select value={speed} onChange={(e) => setSpeed(+e.target.value)}>
                  <option value="1">1×</option>
                  <option value="4">4×</option>
                  <option value="10">10×</option>
                </select>
              </label>
              <span className="timing-note">Δt = 1 s · {t('Sabit adım', 'Fixed step')}</span>
              <button className="export-button" onClick={download}>
                <Download size={15} />
                {t('JSON indir', 'Export JSON')}
              </button>
            </section>
            {error && (
              <div role="alert" className="error">
                {t(
                  'İşlem durduruldu. Geçersiz durum veya güncelliğini yitirmiş onay; ayarları kontrol edip yeni deney çalıştırın.',
                  'Operation stopped. Invalid state or stale approval; check settings and run a new experiment.',
                )}{' '}
                ({error})
              </div>
            )}
            <div className="sr-only" role="status" aria-live="polite">
              {noticeCopy[notice] ?? ''}
            </div>
            {tab === 'lab' && (
              <>
                <div className="layer-flow">
                  <span>{t('Fiziksel süreç', 'Physical process')}</span>
                  <span>→ {t('sensör / ölçüm', 'sensor / observation')} →</span>
                  <span>{t('İkiz tahmini', 'Twin prediction')}</span>
                  <span>→ {t('öneri', 'recommendation')} →</span>
                  <span>{t('İnsan kararı', 'Human decision')}</span>
                </div>
                <LabPanels
                  key={run.id}
                  run={run}
                  frame={frame}
                  lang={lang}
                  history={history !== null}
                  selected={selected}
                  truth={truth}
                  setTruth={setTruth}
                  setGoal={(key, value) => execute((r) => updateSettings(r, { [key]: value }))}
                  setHypothesis={(id) => execute((r) => updateSettings(r, { hypothesis: id }))}
                  setSpeed={(n) => reset({ ...run.scenario, initialSpeed: n })}
                  setModel={(n) => {
                    execute((r) => reviseModel(r, n), 'model');
                  }}
                  onExperiment={startExperiment}
                  onApprove={() => {
                    execute((r) => decide(r, selected, 'approved'), 'approve');
                  }}
                  onReject={() => {
                    execute((r) => decide(r, selected, 'rejected'), 'reject');
                  }}
                  onApply={() => {
                    execute(apply, 'apply');
                  }}
                />
                <div className="return-path">
                  <span>← {t('Yalnızca simülasyona', 'To simulation only')}</span>
                  <span className="return-line" />
                  <span>✓ {t('Onay + sınır kontrolü', 'Approval + constraint check')}</span>
                  <span>← {t('Seçili aday', 'Selected candidate')}</span>
                </div>
              </>
            )}
            <Comparison
              recommendation={recommendation}
              selected={selected}
              onSelect={(id) => {
                setSelected(id);
                setRun(clearPendingApproval);
              }}
              lang={lang}
              stale={recommendation ? !isCurrent(run, recommendation) : false}
            />
            {tab === 'compare' && (
              <div className="compare-actions">
                <button
                  className="experiment-button"
                  disabled={run.plant.t > RUN_LIMIT - FORECAST_HORIZON || history !== null}
                  onClick={startExperiment}
                >
                  {t('Yeni ikiz deneyi', 'New twin experiment')}
                  <ArrowRight size={16} />
                </button>
                <button className="secondary" onClick={() => setTab('lab')}>
                  {t('Onay için laboratuvara dön', 'Return to laboratory for approval')}
                </button>
              </div>
            )}
            <Outcome
              run={run}
              lang={lang}
              finish={() =>
                execute((r) => {
                  const o = r.outcomes.at(-1)!;
                  return stepRun(r, o.end - r.plant.t);
                })
              }
            />
            <section className="history panel">
              <div className="section-heading">
                <div>
                  <h2>{t('Deney kaydı', 'Experiment record')}</h2>
                  <p>
                    {run.id} · {run.events.length} {t('olay', 'events')} · {run.experiments.length}{' '}
                    {t('deney', 'experiments')} · {run.approvals.length} {t('karar', 'decisions')}
                  </p>
                </div>
                <span className="eyeline">{t('GEÇMİŞ SALT OKUNUR', 'HISTORY IS READ ONLY')}</span>
              </div>
              <div className="history-controls">
                <label>
                  {t('Kayıtlı anı incele', 'Inspect recorded instant')}
                  <input
                    type="range"
                    min="0"
                    max={run.frames.length - 1}
                    value={history ?? run.frames.length - 1}
                    onChange={(e) => {
                      setPlaying(false);
                      setHistory(+e.target.value);
                    }}
                    aria-valuetext={`t = ${frame.t} s`}
                  />
                </label>
                <button
                  className="secondary"
                  disabled={history === null}
                  onClick={() => setHistory(null)}
                >
                  {t('Mevcut ana dön', 'Return to current instant')}
                </button>
                <label>
                  {t('Sonraki koşunun seed değeri', 'Seed for next run')}
                  <NumericInput
                    label={t('Sonraki koşunun seed değeri', 'Seed for next run')}
                    min={1}
                    max={999999}
                    value={seed}
                    onCommit={setSeed}
                  />
                </label>
              </div>
              <details>
                <summary>{t('Karar ve değişiklik günlüğü', 'Decision and change log')}</summary>
                <ol className="event-list">
                  {run.events
                    .filter((e) => e.type !== 'step')
                    .map((e) => (
                      <li key={e.id}>
                        <time>{e.t} s</time>
                        <span>{local(lang, eventText[e.type])}</span>
                        <code>#{e.id}</code>
                      </li>
                    ))}
                </ol>
              </details>
              <p className="small-note">
                {t(
                  'Kayıt bu sekmenin belleğindedir. Senaryo seçimi, sıfırlama veya sayfa yenileme kaydı temizler; saklamak için önce JSON indirin.',
                  'The record lives in this tab’s memory. Scenario selection, reset, or reload clears it; download JSON first to retain it.',
                )}
              </p>
            </section>
          </>
        )}
      </main>
      <footer>
        <span>
          <b>DTR</b> · {t('Dijital Üçüz Laboratuvarı', 'Digital Triplet Laboratory')}
        </span>
        <a
          href={lang === 'tr' ? 'https://aserdargun.com/tr/' : 'https://aserdargun.com/'}
          target="_blank"
          rel="noreferrer"
        >
          {t('aserdargun.com · Öğrenme sistemi', 'aserdargun.com · Learning system')} ↗
          <span className="sr-only">{t(' (yeni sekme)', ' (new tab)')}</span>
        </a>
        <span>{t('Fiziksel ↔ İkiz ↔ Zekâ', 'Physical ↔ Twin ↔ Intelligence')}</span>
        <span>
          {t(
            'Eğitim modeli. Saha bağlantısı veya makine komutu yok.',
            'Educational model. No field connection or machine commands.',
          )}
        </span>
      </footer>
    </>
  );
}
