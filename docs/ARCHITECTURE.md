# Mimari / Architecture

Tamamen tarayıcı içi React + TypeScript uygulaması. Runtime ağ istemcisi, API, backend, LLM veya hesap yok. Vite derlemesi statik `dist/` üretir.

```text
Scenario (hidden educational disturbances)
   ↓
plant.ts → sensors.ts → delivered SensorObservation
   ↑                         ↓ initial state / residual evidence
approved command        twin.ts (own ModelVersion and state)
   ↑                         ↓ public snapshot only
approval.ts ← human ← experiments.ts → constraints.ts
   │                         │
   └────────── run.ts ────────┘
              audit / matched-window outcomes / report
```

## Sorumluluklar

| Dosya                   | Sorumluluk                                                                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `engine/types.ts`       | PlantState, SensorObservation, TwinState, ModelVersion, Scenario, Hypothesis, ExperimentBranch, CandidateAction, ConstraintResult, Recommendation, Approval, RunEvent, ExperimentReport |
| `engine/units.ts`       | Merkezi SI/birim dönüşümleri, hidrolik güç ve enerji                                                                                                                                    |
| `engine/physics.ts`     | Sadece parametreli sayısal fonksiyonlar; senaryo veya kayıt erişimi yok                                                                                                                 |
| `engine/plant.ts`       | Süreç durumu ve yalnızca sürece ait bozucu olaylar                                                                                                                                      |
| `engine/sensors.ts`     | Seedli örnekleme, bias, gecikme ve paket kaybı                                                                                                                                          |
| `engine/twin.ts`        | Yalnızca başlangıç gözlemi, kendi model parametreleri ve hız komutları                                                                                                                  |
| `engine/experiments.ts` | Derin kopyalanmış aynı public snapshot üzerinden üç bağımsız dal                                                                                                                        |
| `engine/constraints.ts` | Önce kısıtlar, sonra açık enerji/değişim tercihi                                                                                                                                        |
| `engine/approval.ts`    | Güncellik, eylem/sürüm/varlık/koşu bağlarının yeniden kontrolü                                                                                                                          |
| `engine/run.ts`         | Saf durum geçişleri, olay kaydı, onay/ret, uygulama, sonuç, rapor, salt okunur frame                                                                                                    |
| `engine/scenarios.ts`   | TR/EN altı mekanizma ve insan hipotezleri                                                                                                                                               |
| `i18n.ts`, `sources.ts` | Ortak metinler, sayı görünümü, kaynak metadatası                                                                                                                                        |
| `components/`           | Şema, grafik, üç katman, karşılaştırma, kanıt, sonuç ve yöntem                                                                                                                          |
| `App.tsx`               | Gezinti, koşu yaşam döngüsü, dil, timer ve JSON indirme                                                                                                                                 |

## Bilgi ve eylem sınırı

`ExperimentContext` gizli `PlantState`, `Scenario` veya sensör tamponu içermez. İkiz dosyası süreç veya senaryo modülünü import etmez. Süreç ve ikiz aynı saf denklem ailesini kullanır, fakat parametre nesneleri ve durumları ayrıdır. Senaryo açıklaması ve isteğe bağlı turuncu gerçek durum serisi yalnızca eğitim görünümüdür.

The twin has no plant object or scenario answer. It initializes flow from the first delivered observation, then propagates its own open-loop state using its independent model and public speed commands. Current observations support residual comparison and freshness gating. Neither hypotheses nor scenario descriptions secretly alter model coefficients.

`run.ts` her işlemde girdiyi kopyalar. Deneyler, frame’ler ve olay verisi snapshot olarak kaydedilir. Onayın güncel durumu değişse bile geçmiş onay olayı değişmez. Reset yeni koşu kimliği oluşturur; timer kendi koşu kimliğini kontrol eder. Dil ve sekme değişimi koşuya müdahale etmez.

Geçmiş görüntüleme `replayFrame` ile kopya döndürür; onay ve uygulama kontrollerini kapatır. Bu eylem replay sırasında komut yürütmez. Dışarıdan JSON yükleyerek otomatik kontrol uygulama yoktur.

## Rapor sözleşmesi

`schemaVersion = dtr.experiment/1.0`. JSON; sürüm, `synthetic: true`, birimler, sınırlamalar, başlangıç senaryosu/seed/dt, süreç ve ikiz parametreleri, tüm model sürümleri, örnek ve teslim gözlemleri, frame geçmişi, hipotezler, deney dalları, kısıt sonuçları, öneriler, onay/ret ve eşzamanlı sonuç dizilerini içerir.

Rapor verileri aynı koşuyu denetlemeye yeterlidir; tarayıcı dosyasının değiştirilmesine karşı imza/kimlik doğrulaması sunmaz. Onay mekanizması uygulama içi eğitim sözleşmesidir, güvenlik sertifikası veya server-enforced saha yetkisi değildir.

## Yerel servis ve yayın hazırlığı

`server.mjs` dinleyici portunu kontrol eder. Durdurma, kaydedilmiş PID + checkout cwd + mutlak Vite komutu eşleşmesini gerektirir. Yabancı dinleyiciye sinyal göndermez. `dist/` statik dosyaları başka bir statik sunucuda da kullanılabilir; Azure yapılandırması gelecekte talep edilecek yayına hazırlıktır.

Paket kilidi, TypeScript kontrolü, çekirdek ve gerçek tarayıcı testleri, biçim kontrolü ve CI tanımı teslim edilir. Dağıtım, DNS, diğer depolar ve saha entegrasyonu kapsam dışıdır.
