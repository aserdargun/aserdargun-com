import type { Settings } from './experiment'

export type Lang = Settings['lang']
export const copy = {
  tr: {
    title: 'Zaman Serisi Temel Modelleri Laboratuvarı',
    question: 'Pompanın debisini mi, sensörün okumasını mı tahmin ediyorsun?',
    meta: 'Sentetik deney · %85 sabit hız · 21 ölçüm → 60 saniye',
    loading: 'P-101 ölçümleri ve tahminleri yükleniyor…',
    error: 'P-101 verileri eksik ya da birbiriyle eşleşmiyor. Puanlar hesaplanamadı.',
    retry: 'Yeniden dene',
    guide: 'Nasıl çalışır?',
    close: 'Kapat',
    language: 'Dil',
    scenario: 'Senaryo',
    run: 'Koşu',
    prev: 'Önceki koşu',
    next: 'Sonraki koşu',
    target: 'Hedef',
    sensor: 'Sensör okuması',
    process: 'Süreç debisi',
    flow: 'Debi',
    time: 'Zaman',
    past: 'Geçmiş',
    forecast: 'Tahmin',
    history: '21 ölçüm',
    last: 'Son ölçüm',
    chronos: 'Chronos',
    timesfm: 'TimesFM',
    moirai: 'Moirai',
    twin: 'Dijital ikiz',
    play: 'Zamanı ilerlet',
    pause: 'Duraklat',
    chart: 'P-101 debisi ve tahminler',
    scope: 'Karşılaştırma grubu',
    all: 'Tümü (5)',
    models: 'Üç model',
    original: 'İlk deney',
    scopeNote: {
      all: 'Üç temel modeli son ölçüm ve DTR ikiziyle karşılaştır.',
      models: 'Aynı 21 ölçümden üç medyan tahmin. Referanslar puanlamaya katılmaz.',
      original: 'İlk karşılaştırma yalnızca son ölçümü, Chronos’u ve DTR ikizini içerir.',
    },
    matrix: 'Üç modelin karşılaştırması',
    matrixNote:
      'Her satırda 100 koşunun ortalama MAE değeri var. Parantez içindeki fark, Chronos’a göre hatanın ne kadar azaldığını (−) veya arttığını (+) gösterir.',
    matrixAction: 'Farklar yuvarlamadan önce hesaplanır. Senaryo adına dokunarak grafiği aç.',
    delta: 'Chronos’a göre fark',
    open: 'Grafikte aç',
    cursor: 'İncelenen saniye',
    description:
      '0–20 s arasında sensör ölçümleri, ardından seçilen hedef ve seçilen gruptaki tahminler. Değerleri okumak için zaman kaydırıcısında ok tuşlarını kullan.',
    scoring: 'Puanlanan ufuk',
    horizonNote: 'Yalnızca ilk',
    suffix: 'saniyenin hataları hesaplanıyor. Tahminler aynı.',
    mae: 'Ortalama mutlak hata',
    method: 'Yöntem',
    current: 'Bu koşu',
    average: '100 koşu',
    wins: 'Birincilik',
    best: 'En düşük hata',
    winNote:
      'Son sütun, yöntemin 100 koşunun kaçında en düşük hatayı verdiğini gösterir. Altı çizili sayıyı seçerek bu koşulardan birini aç.',
    flip: 'Hedef değişince',
    flips: 'En düşük hatayı veren yöntem kaç koşuda değişti?',
    inspect: 'Değişen bir koşuyu aç',
    compare: 'Bu koşuda en düşük hata',
    first: 'Sensör',
    second: 'Süreç',
    bias: 'Sensör sapması',
    resistance: 'Direnç değişimi',
    mismatch: 'Model uyumsuzluğu',
    nominal: 'Nominal',
    explanation: {
      bias: '12. saniyeden itibaren sensör 6 m³/h eksik okuyor. Pompanın debisi sabit. Son ölçümü tekrarlamak bu sapmayı da geleceğe taşır.',
      resistance:
        '12. saniyede sistem direnci 0,012’den 0,025’e çıkıyor. Debi düşüyor. İkiz eski dirençle hesap yapıyor.',
      mismatch:
        '12. saniyede pompanın H₀ katsayısı 50 m’den 42 m’ye düşüyor. İkiz 50 m kullanmayı sürdürüyor.',
      nominal:
        'Süreç ve ikiz aynı denklemlerle çalışıyor. Sensör gürültüsü, birbirine çok yakın tahminlerin sırasını değiştirebilir.',
    },
    stored:
      'Chronos-Bolt Tiny, TimesFM 2.5 200M ve Moirai 2.0 R-Small medyanları ile DTR izleri önceden hesaplandı. Tarayıcı yalnızca puanlama ve alıştırma hesaplarını yapar. Canlı çıkarım, saha verisi veya ekipman kontrolü yok.',
    steps: [
      [
        'Geçmişten geleceğe',
        'Zaman serisi, zaman sırasını koruyan ölçümlerdir. Beyaz çizgide saniyede bir okuma var. Sıfırıncı saniyeyi de sayınca 20. saniyeye kadar 21 değer eder. Tahmin ufku sonraki 60 adım, yani 21–80. saniyelerdir.',
      ],
      [
        'Ek eğitim olmadan tahmin (zero-shot)',
        'Zaman serisi temel modeli önceden birçok seriden örüntü öğrenir. Chronos-Bolt Tiny, TimesFM 2.5 200M ve Moirai 2.0 R-Small bu deneyde aynı 21 ölçümü kullandı. Her adım için modelin ürettiği ortanca tahmini (P50) karşılaştırıyoruz. Modeller P-101 üzerinde eğitilmedi ve ince ayar yapılmadı.',
      ],
      [
        'Modeller ve referanslar',
        'Üç model de yalnızca sensör geçmişini gördü. Senaryo, hız ve gelecekteki değerler girdilere dahil edilmedi. Basit referans son değeri 60 kez tekrarlar. DTR ikizi ilk ölçümden başlayıp devre denklemlerini ve sabit hızı kullanır. Gizli değişimi bilmez. Bu bilgi farkı, sonuçları yorumlarken önemlidir.',
      ],
      [
        'Hedefi değiştir',
        'Önce sensörü, sonra simülatördeki süreç debisini seç. Aynı tahminlerin her saniye hedefe olan mutlak uzaklıklarını topla ve adım sayısına böl. Bu değer MAE’dir. Küçük değer daha iyi uyum gösterir. Ufku kısaltırsan aynı tahminin yalnızca ilk bölümünü puanlarsın.',
      ],
    ],
    exercise: 'Pencereyi kendin dene',
    exercisePrompt:
      'Son kaç ölçümün ortalamasını geleceğe taşırsın? Bir ölçümle basit referansı elde edersin. 21’e doğru kaydır ve 12. saniyeden önceki değerlerin etkisini izle.',
    samples: 'Ölçüm sayısı',
    estimate: 'Sabit tahmin',
    separate: 'Bu ayrı alıştırma modellerin girdilerini ve ana karşılaştırmayı değiştirmez.',
    data: 'Deney verileri ve sınırlar',
    caveat:
      'Her senaryoda 100 gürültü tohumu aynı fiziksel seyri paylaşır. Burada yalnızca dört fiziksel seyir var. Süreç debisi, simülatörün saklı cevap anahtarıdır. Bu kısa deney saha başarısını, bir arızanın nedenini veya bir yöntemin genel üstünlüğünü göstermez.',
    calculation:
      'Her koşu için önce seçilen adımlardaki mutlak hataların ortalaması, sonra 100 koşunun ortalaması alınır. Sıralama yuvarlamadan önce belirlenir. Tam eşitlikte tablo sırası kullanılır. Birincilik ve değişim sayıları seçilen gruptaki yöntemlere bağlıdır. Çizgileri gizlemek puanları etkilemez.',
    origin: 'Model kartları, sürümler ve yerel işlemcide üretilen FP32 medyanları',
    research:
      'Salesforce, Moirai 2.0 R-Small sürümünü araştırma amaçlı yayımladı. Bu eğitim deneyinde model ağırlıkları dağıtılmaz.',
    raw: 'Ölçümler ve ikiz',
    medians: 'medyanları',
    sources: 'Kod ve yeniden üretim',
    engine: 'DTR motoru',
    related: 'Öğrenmeye devam et',
    links: ['Endüstriyel ikizler', 'P-101 pompası', 'Dijital üçüz', 'Dünya modelleri', 'Model değerlendirme'],
    chartControls: 'Grafikte gösterilen tahminler',
    read: 'Zaman çizgisini incele',
  },
  en: {
    title: 'Time Series Foundation Models Lab',
    question: 'Are you forecasting pump flow or the sensor reading?',
    meta: 'Synthetic experiment · 85% constant speed · 21 readings → 60 seconds',
    loading: 'Loading P-101 readings and forecasts…',
    error: 'The P-101 files are incomplete or do not match. Scores are unavailable.',
    retry: 'Try again',
    guide: 'How it works',
    close: 'Close',
    language: 'Language',
    scenario: 'Scenario',
    run: 'Run',
    prev: 'Previous run',
    next: 'Next run',
    target: 'Target',
    sensor: 'Sensor reading',
    process: 'Process flow',
    flow: 'Flow',
    time: 'Time',
    past: 'History',
    forecast: 'Forecast',
    history: '21 readings',
    last: 'Last reading',
    chronos: 'Chronos',
    timesfm: 'TimesFM',
    moirai: 'Moirai',
    twin: 'Digital twin',
    play: 'Play timeline',
    pause: 'Pause',
    chart: 'P-101 flow and forecasts',
    scope: 'Comparison group',
    all: 'All five',
    models: 'Three models',
    original: 'Original',
    scopeNote: {
      all: 'Compare three foundation models with the last reading and the DTR twin.',
      models: 'Three medians from the same 21 readings. Baselines are excluded from the scores.',
      original: 'The first comparison includes just the last reading, Chronos and the DTR twin.',
    },
    matrix: 'Three models compared',
    matrixNote:
      'Each row shows mean MAE over 100 runs. The difference in parentheses shows how much lower (−) or higher (+) the error is compared with Chronos.',
    matrixAction: 'Differences use unrounded scores. Select a scenario name to open the chart.',
    delta: 'Difference from Chronos',
    open: 'Open on chart',
    cursor: 'Second to inspect',
    description:
      'Sensor readings at 0–20 s, then the selected target and forecasts from the selected group. Use the arrow keys on the time slider to read the values.',
    scoring: 'Scoring horizon',
    horizonNote: 'Only the first',
    suffix: 'seconds count toward the scores. Forecasts stay fixed.',
    mae: 'Mean absolute error',
    method: 'Method',
    current: 'This run',
    average: '100 runs',
    wins: 'Wins',
    best: 'Lowest error',
    winNote:
      'The last column counts how often each method had the lowest error in 100 runs. Select an underlined count to see a winning run.',
    flip: 'When the target changes',
    flips: 'In how many runs did a different method have the lowest error?',
    inspect: 'Open a run that changed',
    compare: 'Lowest error in this run',
    first: 'Sensor',
    second: 'Process',
    bias: 'Sensor bias',
    resistance: 'Resistance change',
    mismatch: 'Model mismatch',
    nominal: 'Nominal',
    explanation: {
      bias: 'From second 12 the sensor reads 6 m³/h too low. Pump flow stays constant. Repeating the last reading carries the bias forward.',
      resistance:
        'At second 12 system resistance rises from 0.012 to 0.025. Flow drops. The twin still uses the old resistance.',
      mismatch: 'At second 12 the pump coefficient H₀ falls from 50 m to 42 m. The twin still uses 50 m.',
      nominal:
        'The process and twin follow the same equations. Sensor noise can change the ranking of very close forecasts.',
    },
    stored:
      'Chronos-Bolt Tiny, TimesFM 2.5 200M and Moirai 2.0 R-Small medians and DTR traces were computed in advance. Your browser computes scores and the exercise. No live inference, field data or equipment control.',
    steps: [
      [
        'From history to horizon',
        'A time series keeps measurements in time order. The white line shows one reading per second. Counting second zero gives 21 values through second 20. The forecast horizon covers the next 60 steps, seconds 21–80.',
      ],
      [
        'Zero-shot forecasting',
        'A time series foundation model learns patterns across many series in advance. Chronos-Bolt Tiny, TimesFM 2.5 200M and Moirai 2.0 R-Small each received the same 21 readings. We compare the median forecast (P50) for each step. None of these models received training or fine-tuning on P-101.',
      ],
      [
        'What each method knows',
        'All three models saw only past sensor readings. Their inputs excluded the scenario, speed and future values. The simple baseline repeats the last value 60 times. The DTR twin starts from the first measurement and uses circuit equations and a fixed speed. It cannot see the hidden change. These differences in information matter when interpreting the results.',
      ],
      [
        'Switch the target',
        'Select the sensor, then the simulated process flow. For the same forecasts, add the absolute distances to the target at each second and divide by the step count. This gives MAE. A smaller value means a closer fit. Shortening the horizon scores only the start of each forecast.',
      ],
    ],
    exercise: 'Try a different window',
    exercisePrompt:
      'How many recent readings would you average to predict the future? One reading reproduces the baseline. Move toward 21 to see the effect of values from before second 12.',
    samples: 'Reading count',
    estimate: 'Constant forecast',
    separate: 'This separate exercise leaves the model inputs and the main comparison unchanged.',
    data: 'Experiment data and limits',
    caveat:
      'All 100 noise seeds in each scenario share a physical trajectory. There are just four trajectories here. Process flow is a hidden answer key from the simulator. This short experiment cannot establish field performance, diagnose a fault or show that one method is generally superior.',
    calculation:
      'First average the absolute errors over the selected steps in each run, then average over all 100 runs. Rankings use unrounded errors. Exact ties follow table order. Wins and changes depend on which methods are in the selected group. Hiding lines has no effect on scores.',
    origin: 'Model cards, revisions and medians computed offline on CPU in FP32',
    research:
      'Salesforce released Moirai 2.0 R-Small for research use. This educational experiment does not distribute model weights.',
    raw: 'Readings and twin',
    medians: 'medians',
    sources: 'Code and reproduction',
    engine: 'DTR engine',
    related: 'Keep learning',
    links: ['Industrial twins', 'P-101 pump', 'Digital triplet', 'World models', 'Model evaluation'],
    chartControls: 'Forecasts shown on the chart',
    read: 'Explore the timeline',
  },
}
export type Copy = (typeof copy)[Lang]

const formats = new Map<string, Intl.NumberFormat>()
export function number(lang: Lang, value: number, digits = 2) {
  const key = lang + digits
  if (!formats.has(key))
    formats.set(
      key,
      new Intl.NumberFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
        minimumFractionDigits: digits,
        maximumFractionDigits: digits,
      }),
    )
  return formats.get(key)!.format(value)
}
