# Yerel doğrulama kaydı / Local validation record

Güncel [yayın kaydı](https://aserdargun.com/dtr/release.json) ve [uygulama kaynağı](https://github.com/aserdargun/aserdargun-com/tree/main/apps/dtr) ana depoya aittir. Aşağıdaki önceki dağıtım bilgileri ilgili tarihin kayıtlarıdır.

Tarih: **2026-09-20**. macOS, Node.js **22.23.1**, npm **10.9.8**. Bu belge yalnızca gerçekten çalıştırılan kontrolleri kaydeder.

## Sonuç

| Kontrol                | Gerçek sonuç                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------ |
| `npm run format:check` | Geçti; tüm kaynaklar Prettier ile uyumlu                                                               |
| `npm test`             | **34/34 geçti**, Vitest 4.1.11                                                                         |
| `npm run build`        | TypeScript + Vite 7.3.6 başarılı; statik `dist/` üretildi                                              |
| `npm run test:ui`      | **10/10 geçti**, gerçek headless Chromium, tek worker                                                  |
| `npm audit`            | **0** bildirilen bağımlılık açığı                                                                      |
| Dahili tarayıcı        | Codex IAB'de sayfa kimliği, gerçek etkileşim, DOM ve ekran görüntüsü doğrulandı                        |
| Üretim derlemesi       | `vite preview` / 8058 üzerinde nominal deney → onay → uygulama → 60 s sonuç geçti                      |
| Konsol                 | Chromium testlerinde pageerror/console.error yok; IAB dev ve üretim akışlarında error/warn listesi boş |
| Başlat/durdur          | Yönetilen 8057 sunucusu gerçekten durduruldu, kapalı durumu görüldü ve yeniden başlatıldı              |
| Yabancı süreç koruması | İlk denenen 8031 ve 8041 başka süreçlere aitken başlatıcı reddetti; hiçbir yabancı süreç durdurulmadı  |

Son tam doğrulama `npm run validate` ile çalıştırıldı. Kalıcı ekran görüntüleri `DTR_EVIDENCE_DIR` verilerek aynı test koşusundan alındı. Format ve belgelerde sonraki küçük düzenlemeler ayrıca kontrol edilir; kod değişirse ilgili test yeniden çalıştırılır.

## Çekirdek kapsamı

Birim dönüşümleri, elle hesaplanan Q=37.5 m³/h/H=24.875 m nominal referansı, üstel geçiş referansı, geçerli aralıkta sonlu sonuçlar, çekvalf sınırı, geçersiz parametreler, seed tekrarı, farklı seed/sabit süreç gerçeği, farklı oynatma gruplarında aynı sayısal sonuç, gizli direnç/katsayıya kapalı ikiz, sensör biası, paket kaybı/gecikmesi/geri dönüş, gürültü sınırı, bağımsız deney dalları, eşit başlangıç/ufuk/sürüm, gelecek olayı bilmeme, eski veriyle öneriden kaçınma, uygun aday yokluğu, model revizyonu, onay bağları ve geçersizleşme, ret, tarihsel onay olayının korunması, aynı zaman penceresi, başarısız gerçekleşen fayda, reset/salt okunur geçmiş, JSON tutarlılığı, koşu süresi sınırı, aday değişince onayın iptali ve model revizyonunda basınç/gücün anında güncellenmesi.

Okur gördüğü karşılaştırma, kanıt ve sonuç panelleri ile dışa aktarılan deney kaydı, kopyalanmış sayılar yerine motor sabitlerinden ve çalıştığı ufuktan türetilir: karşılaştırma panelindeki tahmin ufku, aday seçim kuralındaki debi toleransı, kanıt panelindeki ölçüm yaşı sınırı ve sonuç panelindeki pencere uzunluğu. Bu sayılar testlerle motor sabitlerine bağlandığı için motor değeri değiştiğinde panel veya kayıt eski sayıyı gösteremez.

## Tarayıcı kapsamı

- Altı senaryonun her biri 16 s ilerletildi; sonuçların farklı mekanizmaları JSON kayıtlarından doğrulandı.
- Direnç senaryosu 20 s → üç aday → yüksek aday → açık onay → ayrı uygulama → 80 s → JSON indirme.
- Hesaplanan karşı örnek: yaklaşık **43.1 m³/h tahmin**, **33.5 m³/h gerçekleşen**. Nominalde her ikisi yaklaşık **37.5 m³/h**; 60 s enerji **0.0588 kWh**.
- Oynat/duraklat/tek adım, 10× duvar saati, oynarken reset ve eski timer’ın yeni koşuya yazmaması.
- Başlangıç hızı, klavyeyle debi hedefi, basınç sınırı, H₀ model revizyonu; onay sonrası zaman ilerlemesiyle geçersizleşme; ret.
- Aday seçimini değiştirip geri döndüğünde eski onay yeniden kullanılamıyor.
- Geçmiş inceleme salt okunur; mevcut ana dönüş; dil değişiminde korunmuş zaman.
- Veri kaybı, beş saniye yaş bilgisi, 36 s’de geri dönüş. SVG ölçüm çizgisinde eksik örnek zamanlarını atlayan **üç ayrı segment** kontrol edildi.
- **320, 390, 768, 1440 px**: TR ve EN laboratuvar, karşılaştırma, yöntem. Belge yatay taşması yok; tablo kendi kaydırma alanında. Grafik birimleri, yöntem kaynakları ve klavye atlama bağlantısı kontrol edildi.
- JSON gerçek tarayıcı indirme olayı yakalandı; dosya okunup şema, onay ve sonuçlarla eşleştirildi.

## Görsel inceleme

Dahili tarayıcıda 1440×1000 masaüstü ve 390×844 mobil görünüm ayrıca incelendi. Tam sayfa ekran görüntüleri dört genişlik için Chromium’dan alındı. Kavram görseli ile son masaüstü ekranı `view_image` kullanılarak birlikte açıldı.

Karşılaştırılan noktalar: koyu/lime/cyan renk sistemi, başlık ve gezinme hiyerarşisi, numaralı altı senaryo, üç bağımsız panel, okunabilir 2D pompa şeması, birimli/lejandlı grafik, ayrı onay ve uygulama yolu, karşılaştırma tablosu, mobil sıralama. İşlevsel çerçeveler ve oklar ilgisiz kutuların içinden geçmiyor. Başlık, slogan, gezinti ve deney eylemi kavramdaki ürün diliyle tutarlı; devam eden koşuda CTA doğal olarak “Süreci sürdür” oluyor.

Bilinçli farklar: kavramın örnek değerleri canlı sayısal sonuçlarla değiştirildi; enerji birimi kWh olarak düzeltildi; dayanaksız belirsizlik çubukları kaldırıldı; kanıt, veri yaşı, ayrı onay/uygulama, geçmiş ve sonuç alanları eklendi. Uygulama bu düzeltmelerle belirlenen görsel sisteme sadık olarak doğrulandı; piksel eşitliği veya dış ajans onayı iddia edilmez.

Yerel kanıt klasörü: `/Users/aserdargun/.codex/visualizations/2026/09/20/01a0bfeb-4f25-7843-8fb7-d4351746022e/`.

- `dtr-iab-1440.png`: dahili tarayıcı, son uygulama ilk ekranı.
- `dtr-iab-390.png`: dahili tarayıcı, mobil ilk ekran.
- `dtr-lab-320.png`, `dtr-lab-390.png`, `dtr-lab-768.png`, `dtr-lab-1440.png`: gerçek Chromium tam sayfa.
- `dtr-outcome-1440.png`: tahmin/gerçekleşen sonucu içeren gerçek koşu.

Kavram referansı (uygulama bağımlılığı değildir): `/Users/aserdargun/.codex/generated_images/01a0bfeb-4f25-7843-8fb7-d4351746022e/exec-8c2b2964-2bb3-4362-be0a-6a0bdcb71f52.png`.

## Düzeltmeler ve doğrulanmamış sınırlar

İlk testlerde iki test seçicisi etiket metnine tam eşleşemedi; rol temelli seçicilere geçildi. Sayısal alanlar klavye girişini engellememesi için odak kaybı/Enter ile uygulanacak şekilde düzeltildi. Direnç senaryosunun 3.2 bar sınırı geçici basınç tepesinde yüksek adayı da eliyordu; amaçlanan fayda/uyumsuzluk deneyini mümkün kılmak için bu eğitim senaryosunun açık basınç sınırı **3.6 bar** seçildi. Hedef çatışması senaryosu uygun aday üretmemeye devam ediyor. Vitest geliştirme bağımlılığı audit bulgusu giderilecek sürüme yükseltildi.

**Bu yerel kayıt kapsamı dışında:** Safari/Firefox test matrisi, tam ekran okuyucu/erişilebilirlik denetimi, saha veya gerçek ekipman testi, fiziksel parametre kalibrasyonu, bağımsız deneysel model geçerlemesi. Otomatik test başarıları bu katmanlara kanıt değildir.

Application-local approval is not an industrial safety system. All outcomes are synthetic; no field validation or certified equipment recommendation is claimed.

## İlk bulut yayını — 2026-09-20

GitHub Actions 35530419975, `4fb1bfc5f11b4335130200d20162bc69dd487577` commitini başarıyla yayımladı: 34 çekirdek testi, 10 yerel tarayıcı testi, artifact kontrolü, yükleme, canlı SHA/dosya özetleri ve 10 üretim tarayıcı testi geçti. Azure varsayılan ortamı `main` üzerinde `Ready`; güncellenme zamanı `2026-09-20T18:53:52Z`. Azure adresi [DTR](https://yellow-plant-0cace2203.2.azurestaticapps.net). Dahili tarayıcıda üç alternatif deneyi ve boş error/warn kaydı ayrıca görüldü.

Bu, tarihli ilk yayın kaydıdır; güncel sürümün commit kimliği canlı `/dtr/release.json` ile son başarılı Actions çalışması arasında eşleştirilmelidir. Özel alan adı için IHS kayıtlarının doğru görünmesi tek başına HTTPS doğrulaması sayılmaz. Yayın topolojisi ve tekrar kontrol komutları [DEPLOYMENT.md](DEPLOYMENT.md) içinde yer alır.
