# AOS — Agent Operating System

AOS’nin Türkçe ve İngilizce ürün, hedef mimari ve teknik anlatım sitesi. Türkçe adı **Ajan İşletim Sistemi**. Bu repo çalışan AOS uygulaması değildir; yeni bir işletim sistemi çekirdeği veya Linux dağıtımı geliştirmez.

Site adresi: [aos.aserdargun.com](https://aos.aserdargun.com). Üst alan: [HNS — Harness Engineering Observatory](https://hns.aserdargun.com/). Portföy: [AI Learning System](https://aserdargun.com/tr/). GitHub/Azure yayın akışı ve alan adı kaydı bu statik siteye aittir.

## Yerelde çalıştırma

Node.js 22+ ve npm gerekir. Model, Python runtime, Docker veya GPU gerekmez. Kilitli bağımlılıklar yalnız site derleme ve test araçlarıdır; tarayıcı çalışma zamanında üçüncü taraf bağımlılık veya uzak servis yoktur.

```sh
npm ci
npm run build
npm start
```

Önizleme: [Türkçe](http://localhost:8030/tr/) · [English](http://localhost:8030/en/). `npm start` arka planda yalnız bu checkout için bir sunucu açar. Mevcut `dist/` dizinini sunar; kaynak düzenlemesinden sonra `npm run build` çalıştırıp sayfayı yenileyin. İlk kurulumdan sonra otomatik canlı yenileme yoktur.

| Komut | Amaç |
| --- | --- |
| `npm run build` | `dist/` içine statik HTML/CSS/JS ve sosyal görseller üretir |
| `npm start` | 127.0.0.1:8030 üzerinde arka plan önizlemesini başlatır |
| `npm run dev` | Ön planda sunucu; durdurmak için Ctrl+C (önce build gerekir) |
| `npm run check` | İçerik, kaynak, ilişki, çizgi geometrisi, iç bağlantı ve üretim çıktısı kontrolleri |
| `npm test` | Playwright Chromium site testleri |
| `npm run validate` | Build → içerik/çıktı kontrolleri → tarayıcı testleri |
| `npm stop` | Yalnız bu checkout’a ait PID, komut ve sağlık kimliği eşleşen arka plan sunucusunu durdurur |

Playwright tarayıcısı ilk kurulumda mevcut değilse:

```sh
npx playwright install chromium
npm run validate
```

8030 başka bir projeye aitse sunucu bunu kapatmaz. Başka port seçin:

```sh
PORT=8031 npm start
```

`npm stop`, kayıtlı portu okur. Varsayılan test yapılandırması 8030 kullanır; farklı portta test için `playwright.config.mjs` içindeki `baseURL` ve `webServer.url` aynı adrese ayarlanmalıdır. Yerel PID kaydı `.local/server.json`, başlangıç logu `.local/server.log` içindedir. Sahiplik doğrulanamazsa stop reddedilir; genel port öldürme komutu yoktur.

## Teslim edilen site

- Her dilde 14 sayfa: altı ana bölüm ve sekiz teknik belge/karar/terim/kaynak sayfası.
- Sistem, görev ve geliştirme için kodla çizilmiş etkileşimli diyagramlar; 16 bileşenin sorumluluk, girdi, çıktı, sınır, ADR ve kanıt bilgisi.
- Basit görev, toparlanma ve insan kontrolü için deterministik açıklamalar. Adımla, oynat, duraklat ve baştan kontrolleri; onay/ret/kontrol devri farklı sonuçlar.
- TR/EN geçişinde görünüm, bileşen, senaryo, adım ve örnek insan seçimi URL’de korunur. Oynatma yeni sayfada duraklatılmış başlar.
- Mobilde okunabilir sıralı mimari kartları, klavye odağı, atlama bağlantısı, reduced-motion; kendiliğinden başlayan hareket yoktur.
- Tarihli uygulama durum kayıtları, kabul ölçütlü yol haritası, 14 mimari karar, 13 kaynak kaydı.
- HNS üst alanı ve DPL/CUL ile kavramsal ilişkiler; TR/EN ana portföye dönüş bağlantıları. Bu bağlantılar runtime entegrasyonu değildir.
- Statik başlık/açıklama, canonical/hreflang, sitemap, robots, TR/EN PNG sosyal görselleri, favicon ve 404 sayfaları.

## Yapı

| Konum | Sorumluluk |
| --- | --- |
| `src/content.mjs` | İki dilli bileşenler, ilişkiler, kararlar, durumlar, kaynaklar, belgeler ve örnek akışlar |
| `src/interactive.mjs` | Diyagram geometrileri, metinsel karşılıklar ve etkileşimli bileşen HTML’i |
| `src/client.mjs` | Yalnız açıklama arayüzü durumu; model/dosya/gateway çağrısı yapmaz |
| `src/pages.mjs` | Statik sayfa şablonları, navigasyon, metadata ve içerik yerleşimi |
| `public/styles.css` | Tasarım sistemi, erişilebilir ve responsive düzenler |
| `scripts/build.mjs` | Tekrarlanabilir statik üretim; kaynak paketine ihtiyaç duymaz |
| `scripts/server.mjs`, `scripts/lifecycle.mjs` | Yalnız yerel önizleme ve checkout kapsamlı başlatma/durdurma |
| `scripts/check.mjs`, `tests/site.spec.mjs` | İçerik, geometri, çıktı ve gerçek tarayıcı kontrolleri |

Uygulama repo ayarı `src/content.mjs` → `site.repository` içindedir: `url: null`, `verified: false`. Adres verilmediği için bağlantı, klonlama/kurulum komutu veya “ajanı başlat” CTA’sı yoktur. Açık kaynak yaklaşımı tasarım hedefidir; uygulama lisansı veya kaynak yayınlandığı iddiası yoktur.

## Yayına hazırlanmış çıktı

`dist/` bağımsız bir statik çıktıdır. Kaynak mimari paketi, agent servisi veya runtime reposu olmadan derlenir ve sunulur. Hedef host tam dizin yollarını (`/tr/.../`, `/en/.../`) ve bilinmeyen yollar için **404 HTTP durumunu** desteklemelidir. Bir SPA catch-all yönlendirmesi eklemeyin.

`staticwebapp.config.json`, statik host için trailing slash, MIME türleri, güvenlik başlıkları ve 404 ayarlarını içerir. Azure üretim ortamında HTTP ve tarayıcı kontrolleriyle sınanır. CSP ağ çağrılarını `connect-src 'none'` ile kapatır. CDN, font servisi, analitik, form veya üyelik yoktur.

Sitemap/canonical/sosyal görsel adresleri `SITE_ORIGIN` ile aynı yayın adresinden üretilir. İngilizce 404 için yerel sunucu dil duyarlıdır; Azure genel 404 sayfası Türkçe ve İngilizce açıklama sunar. Tarayıcı ES modülleri Azure varlık yönlendirmesiyle uyumlu `.js` uzantısıyla üretilir.

## Kanıt ve kapsam

[Doğrulama raporu](docs/VALIDATION.md) · [Site / uygulama ayrımı](docs/SITE_APPLICATION_BOUNDARY.md) · [İçerik bakımı](docs/CONTENT.md) · [Kaynak bütünlüğü kaydı](docs/SOURCE_PROVENANCE.json) · [Tasarım kararları](docs/DESIGN.md).

**Site testleri AOS runtime testi değildir.** Model çalıştırma, CachyOS/GPU uyumu, Ubuntu masaüstü runtime’ı, SQLite servisinin gerçek davranışı, LoRA/adapter geçişi, benchmark ve eğitim yalnız hedef mimari olarak anlatılır. Kaynak durum tarihi **2026-09-19** olarak korunmuştur. İlk site yayın kaydı **2026-09-20**, içerik incelemesi **2026-09-21** tarihlidir; içerik incelemesi yeni bir runtime veya yayın kanıtı değildir.

## GitHub ve Azure yayını

- Repo: [aserdargun/aos-aserdargun-com](https://github.com/aserdargun/aos-aserdargun-com) (private); dal: `main`.
- Abonelik: `aserdargun subscription 4` (`a78f5745-b16b-415a-aaf9-9cfd5d19c6a3`).
- Kaynak grubu: `rg-aos-aserdargun-com`; Static Web App: `swa-aos-aserdargun-com`; West Europe, Free SKU.
- Azure adresi: [delightful-grass-048093703.4.azurestaticapps.net](https://delightful-grass-048093703.4.azurestaticapps.net).
- Tek dağıtım workflow'u: `.github/workflows/deploy-swa-aos-aserdargun-com.yml`.
- `main` push veya manuel çalıştırma: kilitli kurulum → yerel doğrulama → hazır `dist/` yükleme → canlı release/varlık kontrolü → canlı 11 Playwright testi.
- GitHub `AOS_SITE_ORIGIN` değişkeni canonical yayın adresini belirler. Dağıtım anahtarı yalnız repo secret olarak tutulur.
- `/release.json`, yayındaki commit SHA, build zamanı, canonical origin ve kapsamı verir. Model/runtime sürümü değildir.

Canlı kontrol: `node scripts/verify-live.mjs https://aos.aserdargun.com <yayındaki-commit>` ve `PLAYWRIGHT_BASE_URL=https://aos.aserdargun.com npx playwright test`.
