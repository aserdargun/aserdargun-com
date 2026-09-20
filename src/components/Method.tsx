import { ArrowUpRight, BookOpen } from 'lucide-react';
import type { Language } from '../i18n';
import { local, text as tx } from '../i18n';
import { sources } from '../sources';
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
            'DTR, fiziksel süreç ile mühendislik kararı arasında izlenebilir bir bağ kurmak için tasarlanmış sayısal bir deney laboratuvarıdır.',
            'DTR is a numerical experiment laboratory for building a traceable connection between a physical process and an engineering decision.',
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
              'Mühendislik katmanı açıklanabilir kurallar kullanır. Uygulamada LLM, Astra veya başka bir yapay zekâ modeli çalışmaz.',
              'The engineering layer uses explainable rules. No LLM, Astra, or other AI model runs in this application.',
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
              'Q: m³/h; H: m; s: hız oranı. Su yoğunluğu 1000 kg/m³, g = 9.80665 m/s². Nominal H₀ = 50 m, a = 0.008 ve R = 0.012 m/(m³/h)², Hstatic = 8 m, η = 0.72, τ = 5 s. Güç ve enerji pompa miline aittir; elektrik tüketimi olarak yorumlanmaz.',
              'Q: m³/h; H: m; s: speed ratio. Water density 1000 kg/m³, g = 9.80665 m/s². Nominal H₀ = 50 m, a = 0.008 and R = 0.012 m/(m³/h)², Hstatic = 8 m, η = 0.72, τ = 5 s. Power and energy are at the pump shaft; they are not electrical consumption.',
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
              'Sabit Δt = 1 s. Debi geçişi her adımda analitik üstel çözümle, enerji sağ uç dikdörtgen toplamıyla hesaplanır. Oynatma hızı yalnızca duvar saati aralığını değiştirir. Her koşu en fazla 600 s; her karşılaştırma 60 s.',
              'Fixed Δt = 1 s. Flow relaxation uses the analytical exponential solution at each step; energy uses right-endpoint rectangular integration. Playback speed changes only the wall-clock interval. Runs are capped at 600 s; comparisons use 60 s.',
            )}
          </p>
          <p>
            {t(
              'Eğitim aralığı: hız %60–105, debi 0–65 m³/h, basma yüksekliği 0–70 m, H₀ revizyonu 35–60 m. Aralık dışı aday elenir. Negatif veya sonlu olmayan durumlar hata üretir. Statik yüksekliğin altında sıfır ileri akış, ideal çekvalf sınırıdır.',
              'Educational range: speed 60–105%, flow 0–65 m³/h, head 0–70 m, H₀ revision 35–60 m. Out-of-range candidates are excluded. Negative or non-finite states raise errors. Zero forward flow below static lift is an ideal check-valve boundary.',
            )}
          </p>
          <p>
            {t(
              'Sensör gürültüsü aynı seed ile tekrarlanır: debi ±0.18 m³/h, basınç ±0.006 bar, deterministik düzgün dağılımlı örnekler. Bu aralıklar güven aralığı değildir. Eski veri >2 s olduğunda öneri engellenir.',
              'Sensor noise repeats with the same seed: flow ±0.18 m³/h, pressure ±0.006 bar, deterministic uniform samples. These are not confidence intervals. Data older than 2 s blocks recommendations.',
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
              'ITL araştırma çerçevesidir. PDT varlık yapısını; DTR süreç–model–deney–karar–sonuç döngüsünü inceler. DPL karar politikaları, MEM deney belleği, EVL değerlendirme, SEC yetki sınırları açısından kavramsal komşulardır. Bağlı servis veya veri alışverişi yoktur.',
              'ITL is the research framework. PDT explores asset structure; DTR explores process–model–experiment–decision–outcome. DPL (decision policies), MEM (experiment memory), EVL (evaluation), and SEC (authorization) are conceptual neighbors. There are no connected services or data exchange.',
            )}
          </p>
          <p>
            {t(
              'Bu sürüm tarayıcı içinde çalışır, veri göndermez. Yenileme koşuyu siler; önce JSON indirin. JSON geçmişi yalnızca görüntülenir ve dışa aktarılır; saha komutu değildir.',
              'This version runs in the browser and sends no data. Reloading clears the run; download JSON first. History is viewed and exported only; it is not a field command.',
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
