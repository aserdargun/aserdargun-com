import { CheckCheck, ArrowRight } from 'lucide-react';
import type { Run } from '../engine/types';
import type { Language } from '../i18n';
import { number, text as tx } from '../i18n';
export function Outcome({ run, lang, finish }: { run: Run; lang: Language; finish: () => void }) {
  const outcome = run.outcomes.at(-1);
  if (!outcome) return null;
  const n = outcome.actual.length,
    last = outcome.actual.at(-1),
    pred = outcome.predicted[n - 1];
  // The window this outcome actually covers, not a copied forecast length.
  const window = outcome.end - outcome.start;
  const record = run.experiments.find((e) => e.id === outcome.recommendationId)!;
  const actualPeak = n ? Math.max(...outcome.actual.map((p) => p.pressure)) : null;
  const meetsGoal = last
    ? Math.abs(last.flow - record.context.target) <= record.context.tolerance
    : false;
  const initialActual = run.frames.find((f) => f.t === outcome.start)!.plant;
  return (
    <section className="panel outcome" aria-labelledby="outcome-heading">
      <div className="section-heading">
        <div>
          <h2 id="outcome-heading">
            <CheckCheck size={21} />
            {tx(lang, 'Tahminin karşısında gerçekleşen', 'Prediction meets the outcome')}
          </h2>
          <p>
            {outcome.recommendationId} · t = {outcome.start}–{outcome.end} s ·{' '}
            {tx(lang, 'P-101 / simülasyon gerçeği', 'P-101 / simulator truth')}
          </p>
        </div>
        <span className={outcome.completed ? 'success' : 'warning'}>
          {outcome.completed
            ? tx(lang, 'Pencere tamamlandı', 'Window complete')
            : outcome.interrupted
              ? tx(lang, 'Yeni müdahaleyle kesildi', 'Interrupted by new action')
              : `${n}/${window} s`}
        </span>
      </div>
      <p>
        {tx(
          lang,
          'Aşağıdaki gerçekleşen değerler eğitim için simülatörün gerçek durumundan alınır; sensör ölçümü değildir ve ikize geri verilmez.',
          'Actual values below come from simulator truth for education; they are not sensor measurements and are not fed back to the twin.',
        )}
      </p>
      <div className="outcome-grid">
        <div>
          <small>
            {tx(lang, 'Debi / aynı an', 'Flow / same instant')} · t = {last?.t ?? outcome.start} s
          </small>
          <strong>
            {number(pred?.flow)} <ArrowRight size={18} /> {number(last?.flow)} <em>m³/h</em>
          </strong>
          <p>{tx(lang, 'Tahmin → gerçekleşen', 'Predicted → actual')}</p>
        </div>
        <div>
          <small>
            {tx(lang, 'Mil enerjisi / aynı pencere', 'Shaft energy / same window')} · {n} s
          </small>
          <strong>
            {number(pred ? pred.energy - record.context.twin.energy : null, 4)}{' '}
            <ArrowRight size={18} /> {number(last ? last.energy - initialActual.energy : null, 4)}{' '}
            <em>kWh</em>
          </strong>
          <p>{tx(lang, 'Tahmin → gerçekleşen', 'Predicted → actual')}</p>
        </div>
        <div>
          <small>{tx(lang, 'Gerçekleşen debi hedef hatası', 'Actual flow target error')}</small>
          <strong>
            {number(last ? last.flow - record.context.target : null)} <em>m³/h</em>
          </strong>
          <p>{tx(lang, 'Karar anındaki hedefe göre', 'Against the goal at decision time')}</p>
        </div>
      </div>
      {last && (
        <p
          className={
            meetsGoal && actualPeak! <= record.context.pressureLimit ? 'success' : 'warning'
          }
        >
          {tx(lang, 'Gerçekleşen kontrol', 'Actual check')}:{' '}
          {tx(lang, 'en yüksek basınç', 'peak pressure')} {number(actualPeak, 2)} /{' '}
          {number(record.context.pressureLimit, 2)} bar · {tx(lang, 'debi hedefi', 'flow target')}{' '}
          {meetsGoal ? tx(lang, 'sağlandı', 'met') : tx(lang, 'sağlanmadı', 'not met')} ·{' '}
          {tx(lang, 'basınç sınırı', 'pressure limit')}{' '}
          {actualPeak! <= record.context.pressureLimit
            ? tx(lang, 'sağlandı', 'met')
            : tx(lang, 'aşıldı', 'exceeded')}
          {!outcome.completed && ` (${tx(lang, 'kısmi pencere', 'partial window')})`}
        </p>
      )}
      {!outcome.completed && !outcome.interrupted && (
        <button className="secondary" onClick={finish}>
          {tx(lang, `${window} saniyelik sonucu hesapla`, `Compute the ${window}-second outcome`)}{' '}
          <ArrowRight size={16} />
        </button>
      )}
    </section>
  );
}
