# Haftalık veri kapsamı

Her yol ilgili `apps/<kod>/` dizininden başlar. Haftalık denetim bu tablo ile canlı kataloğun birebir eşleşmesini ve gösterilen dosyaların varlığını sınar. Kaynak adresleri uygulamalardaki kayıtlardan alınır. Çalıştırmanın `weekly-evidence` dosyası her gözlemi adresiyle eşler.

**Yayın** sütunundaki fiyatlar kendi hesaplayıcısına girer. Sürüm, yayıncı revizyonu ve araştırma sürümü gibi bağımsız gözlemler `weekly-data.json` içinde ayrı yayımlanır. Bunlar uyumluluk, güvenlik, performans veya dersin tamamının gözden geçirildiği anlamına gelmez. **İnceleme** sütunundaki konular için kod ve iddialar kendiliğinden değişmez. Sabit dersler kaynak envanterinde tutulur. İçerik, veriler ve yayın tarihi takvime göre ilerletilmez.

| Kod | Veri dosyası | Birincil dayanak | Yayın | İnceleme veya sabit kalan |
|---|---|---|---|---|
| aia | src/data/models.ts, src/data/sources.ts, src/data/plans.ts, src/data/vendor-entries.ts | Sağlayıcıların model ve tarife tabloları, yayıncı model kartları | Eşleşen standart modelin milyon belirteç başına giriş, önbellek ve çıkış fiyatları | Yeni ve kaldırılan modeller, bölge, plan, erişim, indirim, karşılaştırma ve ölçümler |
| cpu | src/content/lessons.ts, src/content/programs.ts | RISC-V ISA metni ve sürümlenmiş işlemci simülatörü | Sabit | Komut davranışı, sentez sonuçları, yerel ölçümler |
| rtx | src/data/content.ts | NVIDIA ürün belgeleri ve duyuruları | Belge farkı raporu | Cihaz özellikleri, N1X çıkarımları, 3B varlık |
| llm | src/data/solutions.ts, src/data/source-audit.ts | Üreticinin sürüm deposu ve çalışma ortamı belgeleri | Son kararlı sürüm etiketi ve tarihi | Sürüm geçişi, lisans, donanım uyumu, destek durumu |
| hns | content/sources.json, content/solutions.json | Ürün belgeleri, üreticinin GitHub sürümleri | Sürüm ve tarih | Yetenek ve kanıt sınıflaması |
| dpl | src/data/methods.ts, src/data/policies.ts | Anthropic mühendislik yazıları | Belge farkı raporu | Kural, maliyet ve karar örnekleri |
| cul | src/content/sources.ts | Playwright ve Anthropic belgeleri | Playwright kararlı sürümü | Araç davranışı ve güvenli kullanım senaryosu |
| aos | src/content.mjs | Tarihli 13 mimari belge | Sabit | Tasarım kararları ve erişim sınırları |
| sec | content/sources.json, content/framework-mappings.json | NIST, NCCoE, OWASP, MITRE ATLAS ve ACS yayınları | Belge ve kararlı sürüm farkı | Risk, kontrol eşlemesi ve normatif yorum |
| ctx | content/sources.json | Makaleler, OpenAI ve Anthropic belgeleri | arXiv revizyonu ve tarihi | İddia, bağlam tekniği ve eğitim örnekleri |
| mem | src/data/methods.ts, src/data/scenarios.ts | LangChain ve Anthropic belgeleri | Belge farkı raporu | Bellek yöntemi, sentetik kayıtlar |
| evl | src/data/evidence.ts, src/data/targets.ts | NIST ve üreticilerin değerlendirme belgeleri | Belge farkı raporu | Sabit hedefler, puan ve değerlendirme eşikleri |
| usl | content/public-snapshot.json, content/source-manifest.json, app/atlas-data.ts | Unsloth yayınları ve resmî kurulum belgeleri | Kararlı sürüm ve tarih | 50 dersin kaynak özetleri, kurulum komutları, eğitim sonuçları |
| gpu | app/atlas/curriculum-sources.ts | NVIDIA CUDA, AMD ROCm ve vLLM belgeleri | İlgili sürümler ve belge farkları | Nsight ölçümleri, deneyler, mimari varsayımlar |
| pol | data/languages.js, programming-languages.md | Dil belgeleri ve tarihli IEEE Spectrum listesi | Sabit | Sıralamanın yılı, dil sınıflaması ve örnek kod |
| bld | src/lesson.ts, src/model.ts, tests/blood-check.json | Anomaly Blood belgeleri ve GitHub sürümleri | Son sürüm etiketi, tarihi ve belge değişiklikleri | Örnekler ve derleyici sonuçları Blood 0.0.30 ile sabit |
| cld | src/data/offers.json, src/data/free-tiers.json, src/data/sources.json, src/data/providers.json, src/data/reference-rate.json | Sekiz sağlayıcı, ECB EXR günlük XML ve tarihli CSV | Fiyat, tavan, güvenle ayrışan kota, ilan edilen geçiş ve kur | Uygunluk ve ürün anlamı değişirse paket bekler. Kur dersi sabittir |
| lcl | src/data/catalog-seed.ts, public/data/v1/catalog.json, src/data/change-log.ts | Ülke mağazaları ve yayıncı kartları | Eşleşen Apple yapılandırması, piyasa ve vergi bazlı tutar, model revizyon gözlemi | Belirsiz stok, başka SKU, üçüncü taraf fiyatı, yüzde 35 eşiği, yerel ölçüm, uyum ve model sabitlemeleri |
| wfm | research/sources.json, src/data/catalog/sources.ts | Dünya modeli makaleleri ve araştırma laboratuvarları | Makale revizyonu ve yayın geçmişi | Araştırma adayları, kavramlar ve model iddiaları |
| swi | content/sources.json, content/studies.json | Makaleler, DOI ve yayıncı kayıtları | arXiv revizyonları ve DOI ilişkileri | Çalışmanın yorumu, türler ve çıkarımlar |
| ant | src/experiments/catalog.ts | Kaynak makalelerin DOI kayıtları | Sabit | Karınca simülasyonundaki katsayı ve gözlemler |
| bee | src/experiments/evidence.ts | Kaynak makaleler, PMC ve DOI | Sabit | Arı simülasyonu, deney ve sonuçlar |
| itl | lib/data/field-update.ts | EUR-Lex, DTC ve Modelica yayınları | Belge farkı raporu | Standartlar, mevzuat, olgunluk sınıflaması |
| eng | index.html, src/versions.json | DeepMind ve NVIDIA araştırma sayfaları | Belge farkı raporu | Manifesto, ders yolu ve davranış sürümü |
| gex | src/data/lessons.ts | NVIDIA CUDA belgeleri | Belge farkı raporu | İş parçacığı deneyleri ve model sözleşmesi |
| dlm | src/research.ts | MDLM, LLaDA ve CAPDEC makaleleri | Makale revizyonları | Sentetik P-101 kayıtları, puanlar ve örnekleme kuralları |
| tfl | src/lessons/provenance.ts | vLLM, Hugging Face ve USENIX | vLLM ve Transformers sürümü | Belirteç akışı ve sabit simülasyon değerleri |
| arl | src/lessons/evidence.ts | NIST, OWASP ve OpenAI Agents SDK | SDK sürümü ve belge farkı | Güven sınırları ve senaryo kararları |
| agr | src/core/roster.ts, src/core/openrouter.ts | OpenRouter herkese açık model kataloğu | Sıfır giriş ve çıkış ücretli model kimlikleri gözlemi | Oturumdaki canlı seçim süreci, anahtar, kullanım hakkı, arşiv ve öğretici örnek |
| dgm | src/lesson.ts | Darwin Gödel Machine ve ilgili arXiv makaleleri | Makale revizyonları ve belge farkları | Arşiv seçimi, araştırma sonuçları ve labirent deneyleri |
| lha | src/engine.ts, src/copy.ts | Kurgusal santral olayı ve yerel karar kuralları | Sabit | Vardiya devri, kayıt noktası, kanıt ve sürüm karşılaştırması |
| rsi | src/lesson.ts | Derste belirtilen arXiv makaleleri | Makale revizyonları | Öğretici deney ve iddialar |
| rlv | src/lesson.ts | RLVR, GRPO ve ödül tasarımı üzerine arXiv makaleleri | Makale revizyonları | P-101 sentetik izleri, doğrulayıcı kuralları ve karar bedelleri |
| adp | src/core/models.ts, src/lessons/lessons.ts | PEFT yayınları ve eğitim modeli | PEFT kararlı sürümü | Bellek, eğitim süresi ve sentetik parametreler |
| wml | src/lessons/sources.ts | Makaleler ve Nature | arXiv revizyonları | Dünya modeli deneyleri ve adaptörler |
| jpa | src/sources.ts, src/Research.tsx | JEPA makaleleri, OpenReview ve Meta depoları | Makale ve depo revizyonları | Sabitlenmiş yayın, temsil deneyi ve kaynak yorumu |
| prh | src/lesson.ts | Teorem makalesi ve hipotezin özgün yayını | Makale revizyonları | Teorem varsayımları, hizalama ve örnekler |
| aud | src/notes.tsx, src/pump.ts, src/transcripts.json | Whisper, Supertonic 3, Moshi, Audio-JEPA, DCASE 2026 | Makale ve model revizyonları, görev tanımı | Kurgusal operatör metinleri ve sentetik P-101 sinyalleri |
| tsf | experiment/models.json, src/guide.tsx, src/experiment.ts, public/p101/traces.json, public/p101/predictions.json, public/p101/timesfm.json, public/p101/moirai.json, experiment/summary.json, experiment/compare.py | Amazon Chronos-Bolt Tiny, Google TimesFM ve Salesforce Moirai model kartları, DTR motoru | Üç model kartının güncel revizyonları | Sabit P-101 izleri, medyan tahminler ve MAE sonuçları yalnızca yeniden üretimle değişir |
| dtr | src/sources.ts | Pompa, NIST ve araştırma belgeleri | Belge farkı raporu | Dijital üçüzdeki fizik ve örnek saha sinyalleri |
| pdt | src/modelState.ts, docs/ASSET-SPEC.md | KSB, ifm ve SKF referans varlık belgeleri | Sabit | Sunum geometrisi ve simüle edilen sinyaller |
| vla | src/policy.ts, src/experiment.ts, src/copy.ts | Sentetik P-101 sahnesi ve kural tabanlı denetim robotu | Sabit | Görünür kanıt, talimat ve ayrı hedef ile ibre puanları |
| hex | src/data/content.ts | MIT ve üreticilerin teknik belgeleri | Belge farkı raporu | Mekanik sınırlar ve örnek kontrol parametreleri |
| dcl | src/ils/sources.json, src/data/candidates.ts, src/data/defaults.ts | vLLM, Azure Architecture, FinOps, Google SRE ve makaleler | vLLM sürümü, makale revizyonu | Dağıtım varsayımları, kullanıcı fiyatı ve senaryolar. CLD fiyatı otomatik kopyalanmaz |
| vis | src/content/library.ts | Kaynak makaleler ve üniversite yayınları | DOI kayıt ilişkileri | Yöntemlerin tarihsel anlatımı |
| cvl | src/content/experiments.ts, src/content/i18n.ts | Yerel görüntü işleme deney tanımları | Sabit | Katmanlar, performans deneyi ve kullanıcı görüntüsü |
| ilm | src/catalog/regions.ts, public/models/ATTRIBUTION.md | Yerel dünya kurgusu ve varlık lisansları | Sabit | Oyun dünyası, kayıtlar, atıf ve varlıklar |
