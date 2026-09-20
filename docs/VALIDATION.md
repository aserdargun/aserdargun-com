# Yerel site doğrulaması — 20 Eylül 2026

**Sonuç: geçti.** Bu rapor yalnız AOS tanıtım/dokümantasyon sitesini kapsar. AOS model, ajan runtime, bilgisayar, GPU veya eğitim doğrulaması değildir.

## Ortam ve komutlar

- Node.js 22.23.1; npm 10.9.8; Playwright 1.63.0 / Chromium; macOS.
- Önizleme: `http://localhost:8030/tr/` ve `/en/` (sunucu 127.0.0.1 üzerinde).
- Uygulama içi tarayıcı (IAB): gerçek sayfa açılışı, ana sayfa → mimari geçişi, Supervisor seçimi, ayrıntı güncellemesi, screenshot ve boş hata/uyarı konsol kaydı doğrulandı.
- İlk IAB `127.0.0.1` açılışı `ERR_BLOCKED_BY_CLIENT` verdi; aynı önizlemeye `localhost` ile erişildi. Tarayıcı yolu kullanılabilir kaldı. Playwright, tekrarlanabilir teslim testleri için ek olarak kullanıldı.
- Son tam komut: `npm run validate` → build, check ve 11 Playwright testi **geçti** (tarayıcı testleri 15.9 saniye).
- `npm stop` → `npm start`: bu checkout sunucusu durduruldu ve yeniden başlatıldı; diğer projelerin süreçlerine müdahale edilmedi.

## Gerçekten yapılan kontroller

| Kontrol | Kanıt / sonuç |
| --- | --- |
| Statik üretim | 28 yerelleştirilmiş sayfa, kök giriş, 3 adet 404 dosyası, CSS/JS, favicon, iki 1200×630 sosyal PNG, sitemap ve robots üretildi |
| İçerik ve kaynaklar | 2419 assertion: TR/EN alanları, tekil kimlikler, bileşen/ilişki/ADR/kaynak referansları, kaynak tarihi, açık sınırlamalar, bilinmeyen repo ayarı |
| Çizgi geometrisi | SVG çizgilerinin gerçek ilişki başlangıç/bitiş kutularına ulaşması ve hiçbir düğüm içinden geçmemesi denetlendi |
| İç bağlantılar ve varlıklar | 28 sayfada 686 iç bağlantı/varlık referansı ve fragment hedefi çözüldü |
| Metadata | Tekil sayfa başlıkları, açıklamalar, dil etiketleri, TR/EN alternates, canonical ve 404 noindex kontrol edildi |
| Responsive | 28 sayfanın tamamı 320, 390, 768 ve 1440 px genişliklerinde açıldı: 112 sayfa/viewport kombinasyonu; sayfa düzeyinde yatay taşma yok |
| Sayfa sağlığı | Anlamlı h1/ana içerik ve AOS başlığı bulundu; boş ekran, framework hata katmanı, failed request veya uygulama konsol hatası görülmedi |
| Diyagramlar | Her viewport ve dilde sistem/görev/geliştirme görünümü değiştirildi; bileşen ayrıntısı doğrulandı; seçili Supervisor ve sürüm kararı TR/EN geçişinde korundu |
| Örnek akışlar | Basit görev, toparlanma ve insan kontrolü: adımla, oynat, duraklat, reset, sona ulaşma, dil geçişinde adım/senaryo koruma |
| İnsan kapısı | Oynatma onay noktasında durdu. Onay, ret ve kontrol devri ayrı sonuçlandı; dil geçişi ve yeniden yüklemede seçim korundu; ret/devir ajan eylemini ilerletmedi |
| Klavye | Skip link → ana içerik; Enter ile bileşen seçimi; Space ile görünüm değişimi; mobil menü Enter/Escape; odak stilleri |
| Reduced-motion | Tercih altında CSS scroll-behavior auto; otomatik başlangıç yok; hareket efektleri kapalı |
| Erişilebilirlik taraması | Altı temsilci yüzeyde axe WCAG 2 A/AA + 2.1 AA taraması: ihlal yok. Tam bir erişilebilirlik sertifikasyonu değildir |
| Hatalı URL durumu | Kesirli/geçersiz adım ve bilinmeyen görünüm/bileşen güvenli başlangıca normalize edildi; onaysız insan akışı kapıyı atlamadı |
| 404 | `/en/not-a-page/` gerçek HTTP 404 ve İngilizce hata içeriği verdi; noindex mevcut |
| Ağ sınırı | Temsilci gezinme/etkileşim senaryosunda yalnız localhost site varlığı istekleri gözlendi; CSP `connect-src 'none'`; agent/model endpoint çağrısı yok |
| Kaynak paket bütünlüğü | İşlem öncesi/sonrası 56 dosyanın SHA-256 değerleri aynı; incelenen 13 belge `SOURCE_PROVENANCE.json` içinde kayıtlı |

İlk test turunda paragraf içindeki kapsam bağlantısının yalnız renkle ayırt edilmesi bulundu; alt çizgi eklendi ve test tekrar geçti. Sıkı satır aralıklı, taşması görünür hero yazısının satır kutusunu aşması bir kırpılma gibi sayılıyordu; test gerçek gizlenmiş taşma ile normal tipografik dışa taşmayı ayıracak şekilde düzeltildi. Yatay taşma kontrolü korunmuştur.

Görsel inceleme ana sayfa, üç diyagram görünümü, görev örneği, öğrenme, durum ve belge yüzeylerini kapsadı. Konsept ile gerçek ekran görüntüleri `view_image` üzerinden karşılaştırıldı; renk, başlık, yerleşim, CTA, çizgi/çerçeve, boşluk ve mobil davranış incelemesi `DESIGN.md` içinde. Task görünümünde geri dönüş hattının politika oku ile çakışan parçası ayrıldı. Mobil seçim ayrıntı paneline gider ve geri dönüş bağlantısı sunar.

## Bilinen sınırlar

- Chromium ve Codex IAB doğrulandı; Firefox, Safari, gerçek telefon donanımı veya ekran okuyucuyla tam oturum testi yapılmadı.
- Statik host/Azure dağıtımı, DNS, TLS, CDN cache ve sosyal ağ paylaşım tarayıcıları bu görevde sınanmadı. Yapılandırma yayıma hazırlanmıştır; üretim başarısı iddiası değildir.
- Kaynak repo boş başladığı için teslim commit’i yok; uygulama kanıtları için commit/sürüm verilmediği açık yazıldı. Site paket sürümü 1.0.0’dır.
- Mimari kaynakların 2026-09-19 tarihi değişmedi. Model çalıştırma, donanım kabulü, GUI, SQLite runtime, LoRA/adapter, benchmark ve eğitim hâlâ doğrulama bekleyen hedeflerdir.

Tekrarlama: `npm ci`, gerekiyorsa `npx playwright install chromium`, ardından `npm run validate`. Ekran görüntüleri varsayılan olarak repo dışındaki `/tmp/aos-site-qa` dizinine yazılır; `AOS_SHOTS` ile konum değiştirilebilir. Bu geçici kanıt görselleri statik siteye dahil değildir.
