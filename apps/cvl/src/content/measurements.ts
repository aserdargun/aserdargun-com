import type { Locale, Text } from "./i18n";
import type { LayerId, ExperimentRun } from "../engine/types";
import type { EngineReport } from "../engine/selectEngine";
import type { EngineCapability } from "../engine/cpuEngine";

// The engine owns metric keys, numerical values and the unmodified diagnostic
// record. Only the labels and the reader's explanation change with the locale.
const notes: Record<LayerId, string> = {
  signal: "Cevap anahtarı, düzeylere ayrılmamış sahnedir. PSNR ve SSIM, 32 düzeye indirgeme ve gürültü sonrasında sahnenin ne kadarının korunduğunu gösterir.",
  filtering: "Ayrılabilir süzme işlemi iki boyutlu evrişimle aynı sonucu üretmelidir. RMSE aradaki farkı ölçer.",
  edges: "Değerlendirme bir piksel genişliğindeki bantta yapılır. Sınırın hemen içindeki pikseli işaretleyen algılayıcının sonucu bir piksel gecikmiş sayılır ve yanlış pozitif olarak değerlendirilmez.",
  regions: "Koyu bir nesne ve ton geçişli arka plan, tek bir genel eşiğin aynı tarafında kalabilir. Kaçırılan nesneler yeniden etiketlenmeden kayıp olarak sayılır.",
  geometry: "Doğrular normal formda eşleştirilir. Açısı yanlış bir tepe farklı bir doğruya karşılık gelir.",
  learning: "İki yöntem de aynı pikseller ve aynı cevap anahtarıyla değerlendirilir. Öğrenme hızı, yineleme sayısı, sınıf ağırlıkları ve başlangıç tohumu sabittir. Böylece yöntemlerin etkisi karşılaştırılabilir.",
  depth: "Tek kamera uzaklık yerine sıralama sağlar. Bu nedenle ölçek hatası yerine sıra korelasyonu ölçülür. İpuçları yalnızca bölgeler arasında bir sıralamayı desteklediği için nesne düzeyindeki değer esas alınmalıdır.",
  motion: "Yer değiştirmeyi laboratuvar ürettiği için gerçek değer bilinir. Yerel olarak düz pencereler geçersiz sayılır. Geçerli pencere oranı da bu yüzden sonucun bir parçasıdır. Tek piksellik çizgiler akış penceresinden dar oldukları için bu deneyde kullanılmaz.",
};

const reasons: Record<LayerId, string> = {
  signal: "Her öğe bağımsız işlenebilir. Tam veri paralelliği sağlanır.",
  filtering: "Ayrılabilir evrişim veriye paralel uygulanabilir.",
  edges: "Yerel maksimum olmayan değerlerin bastırılması ve histerezis adımları sıralıdır.",
  regions: "Bağlı bileşenlerin etiketlenmesi sıralı yapılır.",
  geometry: "Hough tepe araması yerel maksimumları kullanan genel bir indirgeme işlemidir.",
  learning: "Eğitim tüm veriyi tek grup olarak sabit bir plana göre kullanır. Veri aktarımı hesaplamadan daha maliyetlidir.",
  depth: "İpuçları her öğe için ayrı birleştirilir.",
  motion: "Her pencerenin çözümü diğerlerinden bağımsızdır.",
};

const diagnostics: Record<string, string> = {
  "not a secure context": "Güvenli bir tarayıcı bağlamı yok.",
  "navigator.gpu is undefined in this browser": "Bu tarayıcıda navigator.gpu tanımlı değil.",
  "requestAdapter() returned null, so no kernel can run here": "requestAdapter() null döndürdü. Burada GPU çekirdeği çalıştırılamaz.",
  "requestDevice() returned null": "requestDevice() null döndürdü.",
  "probe has not run in this environment": "Bu ortamda aygıt henüz sınanmadı.",
};

export function measurementNote(locale: Locale, run: ExperimentRun): string {
  return locale === "en" ? run.notes : notes[run.experimentId];
}

export function capabilityText(locale: Locale, capability: EngineCapability): string {
  if (locale === "en") return capability.reason;
  const reason = reasons[capability.layer as LayerId];
  return reason + (capability.reason.endsWith("; no adapter available") ? " Kullanılabilir bağdaştırıcı yok." : "");
}

export function probeMessage(locale: Locale, message: string): string {
  return locale === "tr" ? diagnostics[message] ?? message : message;
}

export function engineText(locale: Locale, engine: EngineReport): string {
  if (locale === "en") return engine.summary;
  const cpu = "CPU, tüm katmanlarda f64 duyarlılığıyla toplama";
  if (engine.probe.deviceFound) return cpu + " · Veri paralelliği olan katmanlarda WebGPU f32 (" + (engine.probe.vendor ?? "üretici bilinmiyor") + ")";
  if (!engine.probe.unavailableReason) return cpu;
  return cpu + " · WebGPU kullanılamıyor. " + probeMessage(locale, engine.probe.unavailableReason);
}

const names: Record<string, Text> = {
  psnr: { tr: "Tepe sinyal-gürültü oranı", en: "Peak signal-to-noise ratio" },
  ssim: { tr: "Yapısal benzerlik", en: "Structural similarity" },
  mae: { tr: "Ortalama mutlak hata", en: "Mean absolute error" },
  separableVsNaiveRmse: { tr: "İki evrişim arasındaki RMSE", en: "RMSE between convolutions" },
  maxAbsDifference: { tr: "En büyük mutlak fark", en: "Maximum absolute difference" },
  energyRatio: { tr: "Enerji oranı", en: "Energy ratio" },
  precision: { tr: "Kesinlik", en: "Precision" },
  recall: { tr: "Duyarlılık", en: "Recall" },
  f1: { tr: "F1 puanı", en: "F1 score" },
  otsuLevel: { tr: "Otsu eşiği", en: "Otsu threshold" },
  meanIoU: { tr: "Ortalama IoU", en: "Mean IoU" },
  worstMatchedIoU: { tr: "En düşük eşleşme IoU değeri", en: "Lowest matched IoU" },
  matchedObjects: { tr: "Eşleşen nesne sayısı", en: "Matched objects" },
  missedObjects: { tr: "Kaçırılan nesne sayısı", en: "Missed objects" },
  detections: { tr: "Tespit sayısı", en: "Detections" },
  objects: { tr: "Nesne sayısı", en: "Objects" },
  spuriousDetections: { tr: "Hatalı tespit sayısı", en: "Spurious detections" },
  angleErrorDeg: { tr: "Açı hatası (derece)", en: "Angle error (degrees)" },
  rhoError: { tr: "Rho hatası", en: "Rho error" },
  predictedLines: { tr: "Tahmin edilen çizgiler", en: "Predicted lines" },
  truthLines: { tr: "Cevap anahtarındaki çizgiler", en: "Ground truth lines" },
  learnedIoU: { tr: "Öğrenen yöntemin IoU değeri", en: "Learned method IoU" },
  handWrittenIoU: { tr: "Kural tabanlı yöntemin IoU değeri", en: "Handwritten method IoU" },
  iouDelta: { tr: "IoU farkı", en: "IoU difference" },
  finalLoss: { tr: "Son kayıp", en: "Final loss" },
  initialLoss: { tr: "Başlangıç kaybı", en: "Initial loss" },
  foregroundShare: { tr: "Ön plan payı", en: "Foreground share" },
  positiveWeight: { tr: "Pozitif sınıf ağırlığı", en: "Positive class weight" },
  workSize: { tr: "İşlenen görüntü boyutu", en: "Working image size" },
  rankCorrelation: { tr: "Sıra korelasyonu", en: "Rank correlation" },
  objectRankCorrelation: { tr: "Nesne sırası korelasyonu", en: "Object rank correlation" },
  objectsMeasured: { tr: "Ölçülen nesne sayısı", en: "Objects measured" },
  meanEndpointError: { tr: "Ortalama uç nokta hatası", en: "Mean endpoint error" },
  medianEndpointError: { tr: "Ortanca uç nokta hatası", en: "Median endpoint error" },
  validRatio: { tr: "Geçerli pencere oranı", en: "Valid window ratio" },
  shiftDx: { tr: "Yatay kayma", en: "Horizontal shift" },
  shiftDy: { tr: "Dikey kayma", en: "Vertical shift" },
  textureAmplitude: { tr: "Doku genliği", en: "Texture amplitude" },
};

export function metricName(locale: Locale, key: string): string {
  return names[key]?.[locale] ?? key;
}
