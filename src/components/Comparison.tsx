import { Provenance } from './Provenance';
import { ArrowUpRight, Check, X, GitBranch } from 'lucide-react';
import { actionText, local, number, reasonText, text as tx } from '../i18n';
import type { Language } from '../i18n';
import { FORECAST_HORIZON, FLOW_TOLERANCE } from '../engine/run';
import type { Recommendation } from '../engine/types';
export function Comparison({
  recommendation,
  selected,
  onSelect,
  lang,
  stale,
}: {
  recommendation: Recommendation | null;
  selected: string;
  onSelect: (id: string) => void;
  lang: Language;
  stale: boolean;
}) {
  return (
    <section className="comparison panel" aria-labelledby="comparison-heading">
      <div className="section-heading">
        <div>
          <h2 id="comparison-heading">
            <GitBranch size={20} />
            {tx(lang, 'Aynı başlangıç. Üç olasılık.', 'One starting point. Three possibilities.')}
          </h2>
          <p>
            {recommendation
              ? `${recommendation.context.twin.model.id} · t = ${recommendation.context.time}–${recommendation.context.time + recommendation.context.horizon} s · ${tx(lang, 'Aynı parametreler ve dış koşul varsayımı', 'Same parameters and external-condition assumptions')}`
              : tx(
                  lang,
                  'Bir deney çalıştırın; enerji, hedef ve sınırları birlikte inceleyin.',
                  'Run an experiment to compare energy, goals, and limits together.',
                )}
          </p>
        </div>
        <span className="eyeline">
          {tx(lang, 'TAHMİN UFKU', 'FORECAST HORIZON')} <b>{FORECAST_HORIZON} s</b>
        </span>
      </div>
      {recommendation ? (
        <>
          <div
            className="table-scroll"
            tabIndex={0}
            aria-label={tx(
              lang,
              'Kaydırılabilir alternatif tablosu',
              'Scrollable alternatives table',
            )}
          >
            <table>
              <thead>
                <tr>
                  <th>{tx(lang, 'Aday / hız', 'Candidate / speed')}</th>
                  <th>
                    {tx(lang, 'Son debi', 'Final flow')}
                    <small>m³/h</small>
                  </th>
                  <th>
                    {tx(lang, 'Hedef sapması', 'Target error')}
                    <small>m³/h</small>
                  </th>
                  <th>
                    {tx(lang, 'En yüksek basınç', 'Peak pressure')}
                    <small>bar</small>
                  </th>
                  <th>
                    {tx(lang, 'Mil enerjisi', 'Shaft energy')}
                    <small>kWh / {FORECAST_HORIZON} s</small>
                  </th>
                  <th>{tx(lang, 'Uygunluk / gerekçe', 'Eligibility / reason')}</th>
                </tr>
              </thead>
              <tbody>
                {recommendation.branches.map((b) => (
                  <tr key={b.action.id} className={selected === b.action.id ? 'selected' : ''}>
                    <td>
                      <label className="candidate">
                        <input
                          type="radio"
                          name="candidate"
                          value={b.action.id}
                          checked={selected === b.action.id}
                          onChange={() => onSelect(b.action.id)}
                          aria-label={local(lang, actionText[b.action.id])}
                        />
                        <span>
                          {local(lang, actionText[b.action.id])}
                          <small>
                            {number(b.action.speed * 100, 0)}%{' '}
                            <span className="muted">
                              ({b.result.change > 0 ? '+' : ''}
                              {number(b.result.change, 0)} {tx(lang, 'puan', 'pp')})
                            </span>
                          </small>
                        </span>
                      </label>
                    </td>
                    <td>{number(b.points.at(-1)?.flow)}</td>
                    <td>{number(b.result.targetError)}</td>
                    <td>{number(b.result.maxPressure, 2)}</td>
                    <td>{number(b.result.energy, 4)}</td>
                    <td>
                      {b.result.feasible ? (
                        <span className="success">
                          <Check size={15} />
                          {tx(lang, 'Koşullara uygun', 'Meets constraints')}
                        </span>
                      ) : (
                        <span className="warning">
                          <X size={15} />
                          {b.result.reasons.map((r) => local(lang, reasonText[r])).join(' · ')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={`recommendation-summary ${recommendation.preferred ? '' : 'warn-box'}`}>
            <ArrowUpRight size={18} />
            <p>
              {stale
                ? tx(
                    lang,
                    'Başlangıç koşulları değişti. Bu sonuç yalnızca kayıt olarak geçerli; uygulamak için yeni deney çalıştırın.',
                    'Initial conditions changed. This result is a record only; run a new experiment before applying.',
                  )
                : recommendation.preferred
                  ? `${tx(lang, 'Kural tabanlı öneri', 'Rule-based recommendation')}: ${local(lang, actionText[recommendation.preferred])}. ${tx(lang, `Önce debi ±${FLOW_TOLERANCE} m³/h, basınç ve veri geçerliliği; uygun adaylar arasında en düşük enerji, eşitlikte en küçük değişiklik.`, `First flow ±${FLOW_TOLERANCE} m³/h, pressure, and valid data; among feasible candidates, lowest energy, then smallest change.`)}`
                  : tx(
                      lang,
                      'Uygun aday yok. Hedef, basınç veya veri koşulları sağlanmıyor. Motor öneri üretmekten kaçındı.',
                      'No feasible candidate. Goal, pressure, or data constraints are unmet. The engine abstained.',
                    )}
            </p>
          </div>
          <Provenance recommendation={recommendation} lang={lang} />
        </>
      ) : (
        <div className="empty-comparison">
          <span>01 → 02 → 03</span>
          <p>
            {tx(
              lang,
              'Gözlemle. İkizde dene. Alternatifleri burada karşılaştır.',
              'Observe. Experiment in the twin. Compare alternatives here.',
            )}
          </p>
        </div>
      )}
    </section>
  );
}
