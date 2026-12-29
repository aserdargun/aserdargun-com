import type { Hypothesis, Scenario } from './types';
export const scenarios: Scenario[] = [
  {
    id: 'nominal',
    title: { tr: 'Nominal çalışma', en: 'Nominal operation' },
    short: { tr: 'Nominal', en: 'Nominal' },
    description: {
      tr: 'Önce uyumu gözlemleyin. Aynı sistemi temsil eden bağımsız süreç ve ikiz, küçük sensör gürültüsü dışında birbirine yakındır.',
      en: 'Start with agreement. Independent plant and twin represent the same system, with small sensor noise.',
    },
    mechanism: {
      tr: 'H₀ = 50 m, R = 0.012; bozucu etki yok. Hız %85, hedef 38 m³/h.',
      en: 'H₀ = 50 m, R = 0.012; no disturbance. Speed 85%, target 38 m³/h.',
    },
    expected: {
      tr: 'Debi yaklaşık 37.5 m³/h. Nominal uyum, saha doğrulaması değildir.',
      en: 'Flow approximately 37.5 m³/h. Nominal agreement is not field validation.',
    },
    initialSpeed: 0.85,
    target: 38,
    pressureLimit: 3.2,
    changeAt: null,
  },
  {
    id: 'resistance',
    title: { tr: 'Sistem direnci değişimi', en: 'System resistance change' },
    short: { tr: 'Direnç değişimi', en: 'Resistance change' },
    description: {
      tr: 'İlk 12 saniye nominal. Sonra süreç direnci artar; ikiz bu gizli değişimi bilmez. Daha yüksek hız tahmini süreçte aynı kazancı sağlamayabilir.',
      en: 'Nominal for 12 seconds. Then plant resistance increases; the twin does not know this hidden change. A higher-speed prediction may overstate the actual benefit.',
    },
    mechanism: {
      tr: 't = 12 s: süreç R değeri 0.012 → 0.025 m/(m³/h)². İkiz R = 0.012 değerinde kalır. Hedef 43 m³/h.',
      en: 't = 12 s: plant R changes 0.012 → 0.025 m/(m³/h)². Twin keeps R = 0.012. Target 43 m³/h.',
    },
    expected: {
      tr: 'Sensör debisi düşerken ikiz tahmini yüksek kalır. Sapma tek başına nedeni kanıtlamaz.',
      en: 'Sensor flow falls while twin prediction remains high. The residual alone does not establish a cause.',
    },
    initialSpeed: 0.85,
    target: 43,
    pressureLimit: 3.6,
    changeAt: 12,
  },
  {
    id: 'bias',
    title: { tr: 'Sensör sapması', en: 'Sensor bias' },
    short: { tr: 'Sensör sapması', en: 'Sensor bias' },
    description: {
      tr: 'Süreç değişmeden ölçüm değişir. Aynı belirti; sensör sapması, model hatası veya koşul değişimiyle açıklanabilir.',
      en: 'Measurement changes without a plant change. The same symptom may reflect sensor bias, model error, or operating conditions.',
    },
    mechanism: {
      tr: 't = 12 s: debi sensörüne −6 m³/h bias eklenir. Basınç sensörü ve süreç etkilenmez.',
      en: 't = 12 s: a −6 m³/h bias is added to the flow sensor. Pressure sensor and plant are unaffected.',
    },
    expected: {
      tr: 'Debi sapar; basınç uyumlu kalır. Bağımsız ölçüm olmadan kesin teşhis yok.',
      en: 'Flow deviates; pressure still agrees. No definite diagnosis without independent measurement.',
    },
    initialSpeed: 0.85,
    target: 38,
    pressureLimit: 3.2,
    changeAt: 12,
  },
  {
    id: 'data',
    title: { tr: 'Gecikmiş ve eksik veri', en: 'Delayed and missing data' },
    short: { tr: 'Veri kesintisi', en: 'Data interruption' },
    description: {
      tr: 'Ölçüm zamanı ile teslim zamanı aynı değildir. Eski veya eksik veriyle müdahale önerisi ve uygulama durdurulur.',
      en: 'Observation and delivery times differ. Stale or missing data blocks action recommendations and application.',
    },
    mechanism: {
      tr: '12–23 s: paket kaybı. 24–35 s: 5 s gecikme. 36 s itibarıyla güncel veri geri döner.',
      en: '12–23 s: packet loss. 24–35 s: 5 s delay. Fresh delivery resumes at 36 s.',
    },
    expected: {
      tr: 'Grafikte kesinti; gecikmede açık veri yaşı. 2 saniyeden eski veri karara uygun değil.',
      en: 'A visible chart gap; explicit age when delayed. Data older than 2 seconds cannot support a decision.',
    },
    initialSpeed: 0.85,
    target: 38,
    pressureLimit: 3.2,
    changeAt: 12,
  },
  {
    id: 'mismatch',
    title: { tr: 'Model uyumsuzluğu', en: 'Model mismatch' },
    short: { tr: 'Model uyumsuzluğu', en: 'Model mismatch' },
    description: {
      tr: 'Sürecin pompa katsayısı değişir. H₀ için bir hipotez girerek ayrı model sürümünü deneyin; iyileşen uyum bağımsız doğrulama değildir.',
      en: 'The plant pump coefficient changes. Test a hypothesized H₀ in a separate model version; a better fit is not independent validation.',
    },
    mechanism: {
      tr: 't = 12 s: süreç H₀ değeri 50 → 42 m. İkiz H₀ = 50 m değerinde kalır; kendiliğinden güncellenmez.',
      en: 't = 12 s: plant H₀ changes 50 → 42 m. Twin keeps H₀ = 50 m; it does not update automatically.',
    },
    expected: {
      tr: 'Debi ve basınç tahminleri sapar. Kullanıcının H₀ revizyonu yeni sürüm ve yeni deney gerektirir.',
      en: 'Flow and pressure predictions diverge. A user H₀ revision requires a new version and experiment.',
    },
    initialSpeed: 0.85,
    target: 38,
    pressureLimit: 3.2,
    changeAt: 12,
  },
  {
    id: 'conflict',
    title: { tr: 'Hedef çatışması ve geçerlilik', en: 'Conflicting goals and validity' },
    short: { tr: 'Hedef çatışması', en: 'Goal conflict' },
    description: {
      tr: 'Daha fazla debi daha fazla enerji gerektirir. Basınç sınırı ve model aralığı bazı adayları eler; uygun aday olmayabilir.',
      en: 'More flow requires more energy. Pressure constraints and model validity exclude candidates; there may be no feasible action.',
    },
    mechanism: {
      tr: 'Başlangıç hızı %100, hedef 55 m³/h, basınç sınırı 2.6 bar. Yüksek aday %110 ile %105 model sınırının dışında.',
      en: 'Initial speed 100%, target 55 m³/h, pressure limit 2.6 bar. The 110% high candidate exceeds the 105% validity limit.',
    },
    expected: {
      tr: 'Üç aday da elenir. Düşük hız enerjiyi azaltır ama hedefi kaçırır; motor öneriden kaçınır.',
      en: 'All three candidates are excluded. Lower speed saves energy but misses the target; the engine abstains.',
    },
    initialSpeed: 1,
    target: 55,
    pressureLimit: 2.6,
    changeAt: null,
  },
];
export const hypotheses: Hypothesis[] = [
  {
    id: 'unknown',
    title: { tr: 'Henüz yeterli kanıt yok', en: 'Insufficient evidence' },
    description: {
      tr: 'Ölçüm, model ve koşullar birlikte incelenmeli. Sapma bir arıza olasılığı değildir.',
      en: 'Inspect measurements, model and conditions together. A residual is not a failure probability.',
    },
  },
  {
    id: 'resistance',
    title: { tr: 'Sistem direnci değişmiş olabilir', en: 'System resistance may have changed' },
    description: {
      tr: 'Debi düşüşü dirençle uyumlu olabilir; sensör hatası ve model katsayısı da alternatif açıklamalardır.',
      en: 'A flow decrease may be consistent with resistance; sensor error and model parameters remain alternatives.',
    },
  },
  {
    id: 'sensor',
    title: { tr: 'Ölçüm kanalında sapma olabilir', en: 'The sensor may be biased' },
    description: {
      tr: 'Diğer kanalla tutarlılığı kontrol edin. Bu hipotez bağımsız ölçümle sınanmalıdır.',
      en: 'Check consistency with the other channel. This hypothesis requires independent measurement.',
    },
  },
  {
    id: 'model',
    title: { tr: 'Model katsayısı uygun olmayabilir', en: 'The model parameter may be wrong' },
    description: {
      tr: 'Yeni katsayıyı ayrı sürümde deneyin. Aynı ölçümlere uyum, bağımsız doğrulama değildir.',
      en: 'Try the coefficient in a separate version. Fitting the same observations is not independent validation.',
    },
  },
];
