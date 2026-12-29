import { hypotheses } from '../engine/scenarios';
import { MAX_OBSERVATION_AGE } from '../engine/sensors';
import type { Recommendation } from '../engine/types';
import type { Language } from '../i18n';
import { text as tx, local, number, qualityText } from '../i18n';
export function Provenance({
  recommendation,
  lang,
}: {
  recommendation: Recommendation;
  lang: Language;
}) {
  const c = recommendation.context,
    o = c.observation,
    t = (tr: string, en: string) => tx(lang, tr, en);
  return (
    <details className="provenance">
      <summary>
        {t(
          'Bu önerinin kanıtı, varsayımları ve sınırları',
          'Evidence, assumptions, and limits of this recommendation',
        )}
      </summary>
      <dl>
        <dt>{t('İncelenen sorun', 'Problem examined')}</dt>
        <dd>
          {t('Debi hedefi', 'Flow target')} {c.target} ±{c.tolerance} m³/h;{' '}
          {t('ölçümün hedef farkı', 'observed target error')}{' '}
          {number(o.flow === null ? null : o.flow - c.target)} m³/h.{' '}
          {t('Belirti, kesin teşhis değildir.', 'A symptom is not a diagnosis.')}
        </dd>
        <dt>{t('Kullanılan ölçüm', 'Observation used')}</dt>
        <dd>
          FT-101: {number(o.flow)} m³/h · PT-101: {number(o.pressure, 2)} bar.{' '}
          {local(lang, qualityText[o.quality])}. {t('Örnekleme', 'Sampled')} t={o.observedAt} s,{' '}
          {t('teslim', 'received')} t={o.receivedAt} s, {t('yaş', 'age')}={o.age} s.
        </dd>
        <dt>{t('İzlenebilir bağ', 'Traceability')}</dt>
        <dd>
          {recommendation.id} · {c.runId} · {t('revizyon', 'revision')} {c.revision} · P-101 ·{' '}
          {c.twin.model.id} · t={c.time} s
        </dd>
        <dt>{t('İnsan hipotezi', 'Human hypothesis')}</dt>
        <dd>{local(lang, hypotheses.find((h) => h.id === c.hypothesis)!.title)}</dd>
        <dt>{t('Model varsayımları', 'Model assumptions')}</dt>
        <dd>
          H₀={c.twin.model.parameters.shutoff} m; R={c.twin.model.parameters.resistance} m/(m³/h)²;
          η={c.twin.model.parameters.efficiency}; τ={c.twin.model.parameters.tau} s.{' '}
          {t(
            `Parametreler ve aday hızı ${c.horizon} s boyunca sabit. Gelecek gizli bozucu etkiler bilinmiyor.`,
            `Parameters and candidate speed stay fixed for ${c.horizon} s. Future hidden disturbances are unknown.`,
          )}
        </dd>
        <dt>{t('Kısıtlar ve tercih', 'Constraints and preference')}</dt>
        <dd>
          {t('Her adımda basınç', 'Pressure at every step')} ≤{c.pressureLimit} bar;{' '}
          {t('son debi', 'final flow')} {c.target} ±{c.tolerance} m³/h;{' '}
          {t('ölçüm yaşı', 'observation age')} ≤{MAX_OBSERVATION_AGE} s.{' '}
          {t(
            'Uygunlar arasında en düşük mil enerjisi; eşitlikte en küçük hız değişimi. Ağırlıklı puan yok.',
            'Among feasible actions, lowest shaft energy; ties use smallest speed change. No weighted score.',
          )}
        </dd>
      </dl>
      <p>
        {t(
          'Beklenen sonuçlar ve eleme nedenleri tablodaki hesaplanmış değerlerdir. Aynı denklem ailesiyle karşılaştırma saha geçerlemesi değildir. Uygulama sonrası sonuç garanti edilmez; güven yüzdesi veya arıza olasılığı hesaplanmaz.',
          'Expected outcomes and exclusion reasons are the computed values in the table. Comparing the same equation family is not field validation. Applied outcomes are not guaranteed; no confidence percentage or failure probability is computed.',
        )}
      </p>
    </details>
  );
}
