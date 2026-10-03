import { ArrowUpRight, BookOpen } from 'lucide-react';
import type { Language } from '../i18n';
import { local, text as tx } from '../i18n';
import { sources } from '../sources';
import {
  DEFAULT_PARAMETERS,
  FLOW_MAX,
  HEAD_MAX,
  SHUTOFF_RANGE,
  SPEED_RANGE,
} from '../engine/physics';
import { FLOW_NOISE, MAX_OBSERVATION_AGE, PRESSURE_NOISE } from '../engine/sensors';
import { FORECAST_HORIZON, RUN_DT, RUN_LIMIT } from '../engine/run';
import { G, RHO } from '../engine/units';
// Every number this page states about the model is read from the engine, so the
// text cannot describe a different model than the one the laboratory runs.
const p = DEFAULT_PARAMETERS;
const waterAndParameters = (and: string) =>
  `${RHO} kg/m³, g = ${G} m/s². Nominal H₀ = ${p.shutoff} m, a = ${p.pumpCurve} ${and} R = ${p.resistance} m/(m³/h)², Hstatic = ${p.staticHead} m, η = ${p.efficiency}, τ = ${p.tau} s`;
const percentRange = (range: readonly number[]) => range.map((v) => v * 100).join('–');
const shutoffRange = SHUTOFF_RANGE.join('–');
export function Method({ lang }: { lang: Language }) {
  const t = (tr: string, en: string) => tx(lang, tr, en);
  return (
    <div className="method">
      <div className="method-intro">
        <BookOpen size={30} />
        <h1>
          {t('Modeli anlamak, sınırlarını bilmek.', 'Understand the model. Know its limits.')}
        </h1>
        <p>
          {t(
            'DTR, kurgusal P-101 pompalama sürecinde gözlem, bağımsız ikiz, deney, insan kararı ve hesaplanmış sonuç arasında izlenebilir bir bağ kuran sayısal bir laboratuvardır. Altı senaryodaki bütün veriler sentetiktir.',
            'DTR is a numerical laboratory connecting observations, an independent twin, experiments, human decisions and computed outcomes in a fictional P-101 pumping process. All data across its six scenarios are synthetic.',
          )}
        </p>
      </div>
      <div className="method-grid">
        <article className="panel">
          <span className="eyeline">01 · {t('KAVRAM', 'CONCEPT')}</span>
          <h2>{t('Üç katman, açık sınırlar', 'Three layers, explicit boundaries')}</h2>
          <p>
            {t(
              'Umeda’nın Digital Triplet araştırması fiziksel dünya, siber dünya ve entelektüel faaliyetleri birlikte ele alır. DTR bu kavramı süreç simülatörü, bağımsız ikiz ve insanın yürüttüğü hipotez–deney–karar kaydı olarak yorumlar. Bu yorum evrensel bir standart mimari değildir.',
              'Umeda’s Digital Triplet research connects physical, cyber, and intellectual activity worlds. DTR interprets it as a plant simulator, an independent twin, and a human-led hypothesis–experiment–decision record. This interpretation is not a universal standard architecture.',
            )}
          </p>
          <p>
            {t(
              'Mühendislik katmanı açıklanabilir kurallar kullanır. Zekâ katmanı burada insanın hipotez, deney ve karar sürecini ifade eder; uygulamada LLM veya başka bir yapay zekâ modeli çalışmaz.',
              'The engineering layer uses explainable rules. Intelligence here means the human process of forming hypotheses, experimenting and deciding; no LLM or other AI model runs in this application.',
            )}
          </p>
        </article>
        <article className="panel">
          <span className="eyeline">02 · {t('DTR TASARIM TERCİHİ', 'DTR DESIGN CHOICE')}</span>
          <h2>{t('Gözlemden onaylı uygulamaya', 'From observation to approved action')}</h2>
          <ol>
            <li>
              {t(
                'Süreç → sensör → zaman damgalı ölçüm.',
                'Plant → sensor → timestamped observation.',
              )}
            </li>
            <li>
              {t(
                'Ölçüm + kendi parametreleri → ikiz tahmini.',
                'Observation + own parameters → twin prediction.',
              )}
            </li>
            <li>
              {t(
                'İkizde ayrı dallar → kısıt kontrolü → öneri.',
                'Separate twin branches → constraints → recommendation.',
              )}
            </li>
            <li>
              {t(
                'İnsan onayı → yeniden kontrol → yalnızca simülasyonda uygulama.',
                'Human approval → recheck → application only in simulation.',
              )}
            </li>
            <li>
              {t(
                'Aynı zaman penceresi → tahmin/sonuç → JSON kayıt.',
                'Same time window → prediction/outcome → JSON record.',
              )}
            </li>
          </ol>
          <p>
            {t(
              'İkiz başlangıç debisini sensörden alır, sonra kendi durumunu açık çevrim ilerletir. Yeni gözlemler, aynı örnekleme anındaki tahminle karşılaştırılır. Gizli süreç parametreleri, bozucu etkiler ve gelecek senaryo olayları ikize verilmez.',
              'The twin initializes flow from the sensor, then propagates its own state open-loop. New observations are compared with predictions at the same sampling time. Hidden plant parameters, disturbances, and future scenario events are not supplied to it.',
            )}
          </p>
        </article>
        <article className="panel equations">
          <span className="eyeline">
            03 · {t('EĞİTİM MODELİ VARSAYIMI', 'EDUCATIONAL MODEL ASSUMPTION')}
          </span>
          <h2>{t('Pompa ile yükün kesişimi', 'Where pump meets load')}</h2>
          <code>
            Hₚ = H₀ s² − a Q²
            <br />
            Hₛ = Hstatic + R Q²
            <br />
            Qeq = √max(0, (H₀s² − Hstatic)/(a + R))
            <br />
            Qnext = Qeq + (Q − Qeq) exp(−Δt / τ)
            <br />
            Δp = ρgHₚ / 10⁵ [bar]
            <br />P = ρg(Q / 3600)Hₚ / (η · 1000) [kW]
            <br />E = Σ Pnext · Δt / 3600 [kWh]
          </code>
          <p>
            {t(
              `Q: m³/h; H: m; s: hız oranı. Su yoğunluğu ${waterAndParameters('ve')}. Güç ve enerji pompa miline aittir; elektrik tüketimi olarak yorumlanmaz.`,
              `Q: m³/h; H: m; s: speed ratio. Water density ${waterAndParameters('and')}. Power and energy are at the pump shaft; they are not electrical consumption.`,
            )}
          </p>
          <p>
            {t(
              'Pompa/sistem eğrileri ve güç ilişkileri kaynaklıdır. Sayısal katsayılar, sabit verim ve 5 saniyelik birinci dereceden geçiş DTR eğitim varsayımlarıdır; su darbesi veya ayrıntılı hidrolik geçiş çözümü değildir.',
              'Pump/system curves and power relationships are sourced. Numerical coefficients, constant efficiency, and the five-second first-order response are DTR educational assumptions; this is not a water-hammer or detailed hydraulic transient solver.',
            )}
          </p>
        </article>
        <article className="panel">
          <span className="eyeline">04 · {t('SAYISAL YÖNTEM', 'NUMERICAL METHOD')}</span>
          <h2>{t('Tekrarlanabilir, sınırlı', 'Reproducible and bounded')}</h2>
          <p>
            {t(
              `Sabit Δt = ${RUN_DT} s. Debi geçişi her adımda analitik üstel çözümle, enerji sağ uç dikdörtgen toplamıyla hesaplanır. Oynatma hızı yalnızca duvar saati aralığını değiştirir. Her koşu en fazla ${RUN_LIMIT} s; her karşılaştırma ${FORECAST_HORIZON} s.`,
              `Fixed Δt = ${RUN_DT} s. Flow relaxation uses the analytical exponential solution at each step; energy uses right-endpoint rectangular integration. Playback speed changes only the wall-clock interval. Runs are capped at ${RUN_LIMIT} s; comparisons use ${FORECAST_HORIZON} s.`,
            )}
          </p>
          <p>
            {t(
              `Eğitim aralığı: hız %${percentRange(SPEED_RANGE)}, debi 0–${FLOW_MAX} m³/h, basma yüksekliği 0–${HEAD_MAX} m, H₀ revizyonu ${shutoffRange} m. Aralık dışı aday elenir. Negatif veya sonlu olmayan durumlar hata üretir. Statik yüksekliğin altında sıfır ileri akış, ideal çekvalf sınırıdır.`,
              `Educational range: speed ${percentRange(SPEED_RANGE)}%, flow 0–${FLOW_MAX} m³/h, head 0–${HEAD_MAX} m, H₀ revision ${shutoffRange} m. Out-of-range candidates are excluded. Negative or non-finite states raise errors. Zero forward flow below static lift is an ideal check-valve boundary.`,
            )}
          </p>
          <p>
            {t(
              `Sensör gürültüsü aynı seed ile tekrarlanır: debi ±${FLOW_NOISE} m³/h, basınç ±${PRESSURE_NOISE} bar, deterministik düzgün dağılımlı örnekler. Bu aralıklar güven aralığı değildir. Eski veri >${MAX_OBSERVATION_AGE} s olduğunda öneri engellenir.`,
              `Sensor noise repeats with the same seed: flow ±${FLOW_NOISE} m³/h, pressure ±${PRESSURE_NOISE} bar, deterministic uniform samples. These are not confidence intervals. Data older than ${MAX_OBSERVATION_AGE} s blocks recommendations.`,
            )}
          </p>
        </article>
        <article className="panel">
          <span className="eyeline">05 · {t('KANIT VE GEÇERLİLİK', 'EVIDENCE AND VALIDITY')}</span>
          <h2>{t('Neyi biliyoruz?', 'What do we know?')}</h2>
          <ul>
            <li>
              {t(
                'Sentetik ölçüm: simülatör durumundan gürültü ve veri yolu ile üretilir.',
                'Synthetic observation: generated from simulator state through noise and transport.',
              )}
            </li>
            <li>
              {t(
                'Sayısal tahmin: bağımsız ikizin kendi varsayımlarıyla hesaplanır.',
                'Numerical prediction: computed under the independent twin’s assumptions.',
              )}
            </li>
            <li>
              {t(
                'Hesaplanmış deney sonucu: onay sonrası simülatör gerçeğiyle aynı pencere karşılaştırılır.',
                'Computed experiment outcome: compared against simulator truth over the same post-approval window.',
              )}
            </li>
            <li>
              {t(
                'Kaynaklı kavram ile DTR tasarım tercihi ayrı tutulur.',
                'Sourced concepts are distinguished from DTR design choices.',
              )}
            </li>
          </ul>
          <p>
            {t(
              'NIST’in VVUQ yaklaşımı amaçla uyumlu kanıt gerektirir. Yazılım testlerinin geçmesi, aynı denklem ailesinin uyumu veya aynı veriye daha iyi uyum gerçek tesiste doğrulama değildir. Arıza olasılığı, RUL, rulman ömrü, kavitasyon teşhisi veya üretici sınırı hesaplanmaz.',
              'NIST’s VVUQ approach calls for fit-for-purpose evidence. Passing software tests, agreement within one equation family, or improved fit to the same data is not real-plant validation. No failure probability, RUL, bearing life, cavitation diagnosis, or manufacturer limits are computed.',
            )}
          </p>
        </article>
        <article className="panel">
          <span className="eyeline">06 · {t('ARAŞTIRMA BAĞLAMI', 'RESEARCH CONTEXT')}</span>
          <h2>ITL — Industrial Twin Lab</h2>
          <p>
            {t(
              'aserdargun.com öğrenme sisteminde DTR ve PDT, ITL altında yer alır. ITL araştırma çerçevesini, PDT pompa bileşenlerini ve sentetik durum sinyallerini, DTR ise süreç–model–deney–karar–sonuç döngüsünü ele alır. DPL karar politikaları, MEM ajan belleği, EVL değerlendirme, SEC yetki sınırları açısından kavramsal komşulardır. Bu ilişkiler öğrenme bağlamıdır; bağlı servis veya veri alışverişi yoktur.',
              'Within the aserdargun.com learning system, DTR and PDT belong under ITL. ITL provides the research framework, PDT explores pump components and synthetic condition signals, and DTR explores process–model–experiment–decision–outcome. DPL (decision policies), MEM (agent memory), EVL (evaluation), and SEC (authorization) are conceptual neighbors. These are learning relationships; there are no connected services or data exchange.',
            )}
          </p>
          <nav
            className="context-links"
            aria-label={t('İlgili öğrenme uygulamaları', 'Related learning applications')}
          >
            {[
              ['itl', t('ITL · Araştırma çerçevesi', 'ITL · Research framework')],
              ['pdt', t('PDT · Pompa bileşenleri', 'PDT · Pump components')],
              ['dpl', t('DPL · Karar politikaları', 'DPL · Decision policies')],
              ['mem', t('MEM · Ajan belleği', 'MEM · Agent memory')],
              ['evl', t('EVL · Değerlendirme', 'EVL · Evaluation')],
              ['sec', t('SEC · Yetki sınırları', 'SEC · Authorization')],
            ].map(([code, label]) => (
              <a
                key={code}
                href={`https://${code}.aserdargun.com/`}
                target="_blank"
                rel="noreferrer"
              >
                {label} <ArrowUpRight size={14} aria-hidden="true" />
                <span className="sr-only">{t(' (yeni sekme)', ' (new tab)')}</span>
              </a>
            ))}
          </nav>
          <p>
            {t(
              'Deney verileri bu sekmenin belleğinde kalır. Yenileme koşuyu siler; önce JSON indirin. Kayıtlı anlar arayüzde incelenir, tam koşu JSON olarak dışa aktarılır. JSON içe aktarma veya otomatik yeniden yürütme yoktur. İlgili uygulamalar yeni sekmede açılır ve deney kaydını almaz.',
              'Experiment data stay in this tab’s memory. Reloading clears the run; download JSON first. Recorded instants can be inspected in the interface and the full run exported as JSON. JSON import and automatic replay are not available. Related applications open in a new tab and do not receive the experiment record.',
            )}
          </p>
        </article>
      </div>
      <section className="panel sources">
        <h2>{t('Kaynak kaydı', 'Source registry')}</h2>
        {sources.map((s, i) => (
          <article key={s.url}>
            <span className="source-index">0{i + 1}</span>
            <div>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title} <ArrowUpRight size={14} />
              </a>
              <p>{s.publisher}</p>
              <p>{local(lang, s.use)}</p>
              <small>
                {t('Yayın', 'Published')}:{' '}
                {s.published ?? t('Tarih belirtilmemiş', 'Not specified')} ·{' '}
                {t('Erişim', 'Accessed')}: {s.accessed}
              </small>
            </div>
          </article>
        ))}
      </section>
    </div>
  );
}
