import { Activity, Box, BrainCircuit, ArrowRight, FlaskConical, ShieldCheck } from 'lucide-react';
import type { Frame, Run } from '../engine/types';
import type { Language } from '../i18n';
import { number, qualityText, local, text as tx, actionText } from '../i18n';
import { hypotheses } from '../engine/scenarios';
import { isCurrent, canApply } from '../engine/approval';
import { Chart } from './Chart';
import { ProcessDiagram } from './ProcessDiagram';
import { useState } from 'react';
import { NumericInput } from './NumericInput';
import { SHUTOFF_RANGE } from '../engine/physics';
import { FORECAST_HORIZON, FLOW_TOLERANCE, RUN_LIMIT } from '../engine/run';
interface Props {
  run: Run;
  frame: Frame;
  lang: Language;
  history: boolean;
  selected: string;
  truth: boolean;
  setTruth: (b: boolean) => void;
  setGoal: (key: 'target' | 'pressureLimit', n: number) => void;
  setHypothesis: (id: string) => void;
  setSpeed: (n: number) => void;
  setModel: (n: number) => void;
  onExperiment: () => void;
  onApprove: () => void;
  onReject: () => void;
  onApply: () => void;
}
export function LabPanels({
  run,
  frame,
  lang,
  history,
  selected,
  truth,
  setTruth,
  setGoal,
  setHypothesis,
  setSpeed,
  setModel,
  onExperiment,
  onApprove,
  onReject,
  onApply,
}: Props) {
  const t = (tr: string, en: string) => tx(lang, tr, en),
    o = frame.observation;
  const [coefficient, setCoefficient] = useState(run.twin.model.parameters.shutoff);
  const matched =
    o.observedAt === frame.t
      ? frame.twin
      : (run.frames.find((f) => f.t === o.observedAt)?.twin ?? frame.twin);
  const residual = o.flow === null ? null : o.flow - matched.flow;
  const r = run.activeRecommendation,
    branch = r?.branches.find((b) => b.action.id === selected);
  const current = r ? isCurrent(run, r) : false;
  const hypothesis = hypotheses.find((h) => h.id === run.hypothesis)!;
  return (
    <div className="lab-grid">
      <section className="panel physical" aria-labelledby="physical-title">
        <div className="panel-title">
          <Activity size={20} />
          <span>01</span>
          <h2 id="physical-title">{t('Fiziksel süreç', 'Physical process')}</h2>
          <span className="panel-tag">{t('SİMÜLASYON', 'SIMULATION')}</span>
        </div>
        <p className="panel-caption">
          Physical · P-101 / {t('pompalama devresi', 'pumping circuit')}
        </p>
        <div className="schematic">
          <ProcessDiagram lang={lang} />
        </div>
        <div className="readout-pair">
          <div>
            <small>{t('Debi gözlemi', 'Flow observation')}</small>
            <strong>
              {number(o.flow)}
              <em>m³/h</em>
            </strong>
          </div>
          <div>
            <small>{t('Fark basıncı gözlemi', 'Differential pressure')}</small>
            <strong>
              {number(o.pressure, 2)}
              <em>bar</em>
            </strong>
          </div>
        </div>
        <div className="speed-control">
          <label htmlFor="speed">
            {t('Pompa hızı', 'Pump speed')} <b>{number(frame.plant.speed * 100, 0)}%</b>
          </label>
          <input
            id="speed"
            type="range"
            min="60"
            max="105"
            step="5"
            value={frame.plant.speed * 100}
            disabled={run.plant.t > 0 || history || !!r}
            onChange={(e) => setSpeed(+e.target.value / 100)}
          />
          <small>
            {t(
              'Başlangıçta ayarlanır; koşu sırasında değişiklik onaylı adayla uygulanır.',
              'Set at start; changes during a run use an approved candidate.',
            )}
          </small>
        </div>
        {!history && (
          <div className="input-pair">
            <label>
              {t('Debi hedefi', 'Flow target')}
              <span className="input-unit">
                <NumericInput
                  label={t('Debi hedefi (m³/h)', 'Flow target (m³/h)')}
                  min={10}
                  max={60}
                  value={run.target}
                  disabled={history}
                  onCommit={(n) => setGoal('target', n)}
                />
                <span>m³/h</span>
              </span>
            </label>
            <label>
              {t('Basınç sınırı', 'Pressure limit')}
              <span className="input-unit">
                <NumericInput
                  label={t('Basınç sınırı (bar)', 'Pressure limit (bar)')}
                  min={1}
                  max={5}
                  step={0.1}
                  value={run.pressureLimit}
                  disabled={history}
                  onCommit={(n) => setGoal('pressureLimit', n)}
                />
                <span>bar</span>
              </span>
            </label>
          </div>
        )}
        <div className={`sensor-strip ${o.quality !== 'fresh' ? 'stale' : ''}`}>
          <div>
            <span className="status-dot" />
            {t('Sensör → ölçüm', 'Sensor → observation')}
            <b>{local(lang, qualityText[o.quality])}</b>
          </div>
          <p>
            {t('Örnekleme', 'Sampled')} t={o.observedAt} s · {t('Teslim', 'Received')} t=
            {o.receivedAt} s · {t('Yaş', 'Age')} {o.age} s
          </p>
        </div>
      </section>
      <section className="panel twin" aria-labelledby="twin-title">
        <div className="panel-title">
          <Box size={20} />
          <span>02</span>
          <h2 id="twin-title">{t('Dijital ikiz', 'Digital twin')}</h2>
          <span className="panel-tag">{frame.twin.model.id}</span>
        </div>
        <p className="panel-caption">
          Twin · {t('bağımsız durum, açık varsayımlar', 'independent state, explicit assumptions')}
        </p>
        <Chart frames={run.frames.filter((f) => f.t <= frame.t)} lang={lang} truth={truth} />
        <div className="readout-pair">
          <div>
            <small>
              {t('Debi sapması', 'Flow residual')} · t={o.observedAt} s
            </small>
            <strong className="cyan-text">
              {number(residual)}
              <em>m³/h</em>
            </strong>
          </div>
          <div>
            <small>
              {t('İkiz mil gücü', 'Twin shaft power')} · t={frame.t} s
            </small>
            <strong>
              {number(frame.twin.power, 2)}
              <em>kW</em>
            </strong>
          </div>
        </div>
        <p className="pressure-comparison">
          {t('Basınç: sensör / aynı andaki ikiz', 'Pressure: sensor / twin at same instant')}:{' '}
          <b>
            {number(o.pressure, 2)} / {number(matched.pressure, 2)} bar
          </b>
        </p>
        <p className="small-note">
          {t(
            'Sapma = sensör − aynı andaki tahmin.',
            'Residual = sensor − prediction at the same instant.',
          )}{' '}
          {o.quality !== 'fresh' &&
            t(
              'Eski/eksik veri güncel kanıt değildir.',
              'Stale/missing data is not current evidence.',
            )}
        </p>
        <label className="check-label">
          <input type="checkbox" checked={truth} onChange={(e) => setTruth(e.target.checked)} />
          {t('Eğitim için simülatör gerçeğini göster', 'Show simulator truth for learning')}
        </label>
        <details className="model-settings">
          <summary>
            {t('Model parametresi ve yeni sürüm', 'Model parameter and new version')}
          </summary>
          <p>
            {t(
              'Hipotezinizi H₀ ile deneyin. Süreç katsayısı değişmez; mevcut onay geçersiz olur.',
              'Test your H₀ hypothesis. Plant coefficient stays unchanged; existing approval becomes invalid.',
            )}
          </p>
          <label>
            H₀ (m)
            <input
              type="number"
              min={SHUTOFF_RANGE[0]}
              max={SHUTOFF_RANGE[1]}
              step="1"
              value={coefficient}
              onChange={(e) => setCoefficient(+e.target.value)}
            />
          </label>
          <button
            className="secondary"
            disabled={
              history ||
              !Number.isFinite(coefficient) ||
              coefficient < SHUTOFF_RANGE[0] ||
              coefficient > SHUTOFF_RANGE[1]
            }
            onClick={() => setModel(coefficient)}
          >
            {t('Ayrı sürüm oluştur', 'Create separate version')}
          </button>
          <p>
            {t(
              'Aynı veriye uyum, bağımsız doğrulama değildir.',
              'Fitting the same data is not independent validation.',
            )}
          </p>
        </details>
        <div className="model-foot">
          <span>H₀ {frame.twin.model.parameters.shutoff} m</span>
          <span>R {frame.twin.model.parameters.resistance}</span>
          {/* Read from the model like its siblings, so a changed default cannot
              leave this panel showing a stale number. */}
          <span>η {frame.twin.model.parameters.efficiency}</span>
        </div>
      </section>
      <section className="panel intelligence" aria-labelledby="intelligence-title">
        <div className="panel-title">
          <BrainCircuit size={20} />
          <span>03</span>
          <h2 id="intelligence-title">{t('Mühendislik kararı', 'Engineering decision')}</h2>
        </div>
        <p className="panel-caption">
          Intelligence ·{' '}
          {t('hipotez, deney ve insan kararı', 'hypothesis, experiment, human decision')}
        </p>
        {history ? (
          <div className="history-notice">
            <ShieldCheck />
            <h3>{t('Geçmiş / salt okunur', 'History / read only')}</h3>
            <p>
              {t(
                'Seçili anı incelemek yeni onay veya uygulama üretmez. Karar eylemleri için mevcut ana dönün.',
                'Inspecting a past frame creates no approval or application. Return to the current instant for decision actions.',
              )}
            </p>
            <p>
              t = {frame.t} s · {run.id}
            </p>
          </div>
        ) : (
          <>
            <label className="hypothesis-label">
              {t('Bir hipotez seçin', 'Choose a hypothesis')}
              <select value={run.hypothesis} onChange={(e) => setHypothesis(e.target.value)}>
                {hypotheses.map((h) => (
                  <option key={h.id} value={h.id}>
                    {local(lang, h.title)}
                  </option>
                ))}
              </select>
            </label>
            <div className="explanation">
              <span className="eyeline">{t('KANITIN SINIRI', 'EVIDENCE BOUNDARY')}</span>
              <p>{local(lang, hypothesis.description)}</p>
            </div>
            <div className="experiment-spec">
              <span>
                {t('Tahmin ufku', 'Forecast horizon')}
                <b>{FORECAST_HORIZON} s</b>
              </span>
              <span>
                {t('Debi toleransı', 'Flow tolerance')}
                <b>±{FLOW_TOLERANCE} m³/h</b>
              </span>
              <span>
                {t('Dış koşullar', 'External conditions')}
                <b>{t('Sabit varsayım', 'Assumed constant')}</b>
              </span>
            </div>
            <button
              className="experiment-button"
              disabled={run.plant.t > RUN_LIMIT - FORECAST_HORIZON}
              onClick={onExperiment}
            >
              <FlaskConical size={18} />
              {t('İkizde üç alternatifi dene', 'Test three alternatives in twin')}
              <ArrowRight size={17} />
            </button>
            <div className="approval-checkpoint">
              <h3>
                <ShieldCheck size={17} />
                {t('İnsan onay noktası', 'Human approval checkpoint')}
              </h3>
              {!r ? (
                <p>
                  {t(
                    'Önce deney çalıştırın. Denemek süreci değiştirmez.',
                    'Run an experiment first. Testing does not change the plant.',
                  )}
                </p>
              ) : (
                <>
                  <p>
                    {!current
                      ? t(
                          'Koşullar değişti; yeni deney gerekli.',
                          'Conditions changed; a new experiment is required.',
                        )
                      : `${local(lang, actionText[selected])} · P-101 · ${number(branch?.action.speed === undefined ? null : branch.action.speed * 100, 0)}% · ${r.context.twin.model.id} · t=${r.context.time} s`}
                  </p>
                  <div className="decision-buttons">
                    <button
                      className="secondary"
                      disabled={
                        !current || !branch?.result.feasible || run.approval?.status === 'pending'
                      }
                      onClick={onApprove}
                    >
                      {t('Seçili adayı onayla', 'Approve selected candidate')}
                    </button>
                    <button className="quiet-button" disabled={!current} onClick={onReject}>
                      {t('Reddet', 'Reject')}
                    </button>
                  </div>
                  <button
                    className="apply-button"
                    disabled={
                      !run.approval ||
                      !canApply(run, run.approval) ||
                      run.approval.actionId !== selected
                    }
                    onClick={onApply}
                  >
                    {t('Simülasyonda uygula', 'Apply to simulation')} <ArrowRight size={16} />
                  </button>
                </>
              )}
              <small>
                {t(
                  'Yalnızca P-101 eğitim simülasyonu. Saha yetkisi değildir.',
                  'P-101 educational simulation only. No field authority.',
                )}
              </small>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
