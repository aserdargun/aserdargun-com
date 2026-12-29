# DTR — Digital Triplet Laboratory

**Dijital Üçüz Laboratuvarı · Physical ↔ Twin ↔ Intelligence**

Sistemi gözlemle. İkizde dene. Kanıtla karar ver.

React + TypeScript ile tarayıcı içinde çalışan, Türkçe/İngilizce bir sayısal deney laboratuvarı. P-101 kurgusal pompalama devresi, ayrı sensör/veri yolu, bağımsız dijital ikiz, üç alternatif, açıklanabilir kısıtlar, insan onayı, tahmin–sonuç karşılaştırması ve sürümlü JSON deney kaydı içerir.

**Bütün veriler sentetiktir.** PLC/DCS, OPC UA, MQTT, saha telemetrisi, LLM, hesap, API anahtarı, backend ve harici veri deposu yoktur.

## aserdargun.com öğrenme sistemindeki yeri

DTR, [ITL — Industrial Twin Lab](https://aserdargun.com/itl/) altındaki sayısal deney laboratuvarıdır. Aynı araştırma ailesindeki [PDT](https://aserdargun.com/pdt/) pompa bileşenlerini ve sentetik durum sinyallerini, DTR ise bağımsız modelle deney yapmayı, insan onayını ve tahmin–sonuç farkını inceler.

[Ana öğrenme sistemi](https://aserdargun.com/tr/) ve [uygulama haritası](https://aserdargun.com/tr/applications/) bu öğrenme ilişkilerini bir araya getirir. Kavramlar ve yöntem ekranında ITL, PDT, DPL, MEM, EVL ve SEC bağlantıları bulunur. Altbilgideki ana site bağlantısı seçili TR/EN dilini izler. Bağlantılar yeni sekmede açılır; mevcut koşu bellekte kalır ve diğer uygulamalara aktarılmaz. Bunlar servis, saha veya ILS entegrasyonu anlamına gelmez.

## Kurulum ve yerel çalıştırma

[Canlı laboratuvar](https://aserdargun.com/dtr/) · [Herkese açık kaynak](https://github.com/aserdargun/aserdargun-com/tree/main/apps/dtr)

Komutları ana deponun `apps/dtr` dizininde çalıştırın.

Node.js 22.12+ ve npm gerekir. İlk kurulum paketleri indirir; uygulama çalışırken harici ağa veya API’ye ihtiyaç duymaz. Sistem yazı tipleri kullanılır.

```sh
npm ci
npm start
```

Önizleme: **http://127.0.0.1:8057**

```sh
npm run status      # Dinleyici PID ve checkout sahipliği
npm stop            # Yalnızca kaydedilmiş ve cwd/komutu doğrulanmış DTR süreci
npm run dev         # Alternatif: terminalde önde çalıştır; Ctrl+C ile durdur
npm run build       # TypeScript denetimi + yayımlanabilir dist/
npm run preview     # Derlemenin yerel önizlemesi: http://127.0.0.1:8058
```

Başlatıcı başka projenin kullandığı portu kapatmaz; hata ile durur. 8057 doluysa başka süreçleri kapatmayın. Özel geliştirme portu için `npm run dev -- --port 8060` kullanılabilir; yönetilen başlatıcı/durdurucu yalnızca 8057 ve kaydettiği PID üzerinde çalışır. CI portu `playwright.config.ts` ile sabittir. `.codex/environment.toml` Run / Validate / Stop eylemlerini tanımlar.

## İlk uçtan uca deney

1. Laboratuvarda nominal davranışı gözlemleyin; `+1 s` deterministik tek adım atar.
2. **02 Direnç değişimi** senaryosunu seçin. İlk 12 s nominaldir; sonra gizli süreç direnci artar. 20 s civarında duraklatın.
3. **İkizde üç alternatifi dene**. Ana süreç değişmez; her aday aynı andan 60 s hesaplanır.
4. Tabloda **Daha yüksek** adayını seçin. Kullanılan ölçüm, model sürümü, varsayımlar ve eleme gerekçelerini açın.
5. **Seçili adayı onayla**, ardından ayrı eylem olan **Simülasyonda uygula**.
6. **60 saniyelik sonucu hesapla**. Bu eylem ana süreci 60 s penceresinin sonuna kadar ilerletir. Yaklaşık 43.1 m³/h tahminine karşı yaklaşık 33.5 m³/h gerçekleşir; gerçek basınç da karar anındaki sınırı aşabilir. İkiz başarısı garanti değildir.
7. **JSON indir** ile başlangıç, seed, model sürümleri, ölçümler, alternatifler, onay/ret ve sonuçları indirin.

Diğer senaryolar: nominal, sensör biası, veri kaybı/gecikmesi, model uyumsuzluğu ve uygun aday bulunmayan hedef çatışması. Her senaryonun girdisi, mekanizması ve gözlenebilir sonucu arayüzde açıklanır.

Başlangıç hızı yalnızca t=0 iken ayarlanır. Koşu içindeki hız değişiklikleri aday–onay–uygulama yolunu izler. Sayısal alanlar odak kaybı veya Enter ile uygulanır. Dil değiştirmek koşuyu sıfırlamaz. 1×/4×/10× yalnızca oynatma aralığıdır, fiziksel zaman adımı hep 1 s’dir.

## Doğrulama

```sh
npx playwright install chromium   # Bu makinede tarayıcı yoksa, bir kez
npm test                         # Sayısal çekirdek ve onay/izlenebilirlik testleri
npm run test:ui                   # Gerçek Chromium kullanıcı akışları
npm run validate                 # Format + test + TypeScript/build + tarayıcı
npm run format                   # Kaynak biçimlendirme
```

İsteğe bağlı kalıcı ekran görüntüleri:

```sh
DTR_EVIDENCE_DIR=/absolute/path/to/evidence npm run test:ui
```

[DTR iş akışı](../../.github/workflows/dtr-validate.yml) uygulamayı doğrular. [Ortak yayın iş akışı](../../.github/workflows/azure-static-web-apps-red-tree-06630f303.yml) ana dalı yayımlar. [Yayın ve sürüm kontrolü](docs/DEPLOYMENT.md) dosyasında çalıştırma adımları var.

## Belgeler ve sınırlar

- [Denklemler, birimler ve varsayımlar](docs/MODEL.md)
- [Mimari ve bilgi sınırları](docs/ARCHITECTURE.md)
- [Kaynak kaydı](docs/SOURCES.md)
- [Görsel yaklaşım](docs/DESIGN.md)
- [Gerçekleştirilen kontroller](docs/VALIDATION.md)

Sekme belleği dışında veri saklanmaz. Yenileme, reset ve senaryo seçimi mevcut koşuyu temizler; önce JSON indirin. Geçmiş kaydırıcısı yalnızca kayıtlı anları görüntüler; yeni kontrol eylemi veya tekrar uygulama üretmez. JSON içe aktarma/otomatik yeniden yürütme bu sürümde yoktur. En fazla 600 s/koşu, 60 s/deney; t>540 s’de yeni deney engellenir.

Bu tarayıcı onay mekanizması endüstriyel emniyet sistemi, saha kontrol yetkisi veya sertifikasyon değildir. Yazılım doğrulaması, gerçek tesiste model geçerlemesi sayılmaz. RUL, rulman ömrü, arıza olasılığı, kavitasyon ve üretici ekipman sınırları hesaplanmaz.

## English quick start

DTR is a standalone bilingual numerical experiment lab, with a fictional P-101 plant, independent observations and twin, isolated what-if branches, explicit human approval, and matched-window outcomes. All data are synthetic. No runtime AI, account, keys, backend, telemetry, or field control.

Use `npm ci && npm start`, then open **http://127.0.0.1:8057** and choose EN. `npm run validate` runs formatting, numerical tests, production build and real Chromium UI tests; install Chromium once with `npx playwright install chromium`. `npm stop` checks ownership before stopping only this checkout’s managed process.

Try Resistance change → run to 20 s → Test three alternatives → Higher speed → Approve → Apply to simulation → Compute the 60-second outcome → Export JSON. The model predicts about 43.1 m³/h while the disturbed plant reaches about 33.5 m³/h. This difference is a computed result, not a scripted success card.

The `dist/` directory is a static release artifact. The main-branch workflow validates and deploys the artifact to Azure Static Web Apps, then checks its commit, asset hashes, security headers and browser flows. See [deployment configuration](docs/DEPLOYMENT.md). Runs live in memory only; export before reset, scenario change, or reload. History viewing never re-applies a command. The Methods screen contains fully translated equations, assumptions, source metadata and limitations.

Within the [aserdargun.com learning system](https://aserdargun.com/), DTR and PDT are ITL companions. PDT focuses on pump components and synthetic condition signals; DTR focuses on experiments, human decisions and computed outcomes. The Methods screen links related learning applications, and the footer opens the root site in the selected language. Links open new tabs without transferring experiment data.
