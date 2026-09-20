# Görsel sistem ve inceleme kaydı

2026-09-20. Altı yüzeyli bir Image Gen konsepti görsel yön için üretildi: ana sayfa, mimari gezgini, görev örneği, çevrim dışı öğrenme, durum/yol haritası ve teknik belgeler. Konsept bir görsel referanstır; içerik ve mimari doğruluk için kullanıcı gereksinimleri ile kaynak belgeler esas alındı. Kullanıcıdan tasarım onayı istendiği veya alındığı iddia edilmez.

## Tasarım sistemi

- Nötr koyu zemin `#111310`; yüzey `#171a16`; çizgi `#363b32`.
- Ana metin `#f2f3ed`; ikincil metin `#a6afa0`; lime `#c5f36b`; cyan `#8bd9e4`.
- Yerel Arial/Helvetica yazı ailesi ve sistem monospace. Harici font isteği yok.
- Büyük, sıkı aralıklı üç satırlı ürün başlığı; sağda yerel kodla üretilmiş akış.
- İnce kurallı açık bölümler; yuvarlak panel yığınları yok. Diyagram ve gösterim yalnız anlamlı çalışma çerçevelerinde.
- Mimari düğümler gerçek HTML düğmeleri; oklar SVG. Mobilde çizim küçültülmez, sıralı açıklama kartlarına dönüşür.
- Gösterim hareketi kullanıcı tarafından başlatılır. Reduced-motion altında CSS hareket ve yumuşak kaydırma kapatılır.

## Konsept / uygulama karşılaştırması

Konsept ve son tarayıcı ekran görüntüleri `view_image` ile karşılaştırıldı. Konsept 1536×1024 bir altı-panel panosudur; gerçek sayfalar 1440, 768, 390 ve 320 piksel genişliklerinde incelendi. Altı-panel panoyu tam sayfa görünümü gibi esnetmek yerine her sayfanın kendi okunabilir düzeni doğrulandı.

| İncelenen nokta | Sonuç / bilinçli uyarlama |
| --- | --- |
| Başlık, metin ve CTA | Üç satır, iki eylem ve ürün amacı korundu. Konseptin taslak metinleri kullanıcı tarafından verilen kesin kapsamla değiştirildi. |
| Tipografi | Büyük başlık, sade gövde ve küçük monospace açıklamalar; mobil satır kırılımları gözle kontrol edildi. |
| Renkler | Koyu nötr sistem ve sınırlı lime/cyan korundu. Doğrulama sözcüğü lime ile vurgulandı. |
| Yerleşim ve boşluk | Solda anlatım / sağda akış, altındaki üç ilke, diyagram ve sağ ayrıntı paneli, belgelerde sol dizin korundu. |
| Çizgiler ve çerçeveler | Konseptin sadeleştirilmiş okları gerçek ilişki verisine göre yeniden çizildi. Supervisor → masaüstü, model → executor veya eğitim → otomatik canlı sürüm bağlantısı yok. |
| Mobil | Menü, tek kolon, okunabilir sıralı mimari kartları, iki sütun oynatma kontrolleri. Sayfa düzeyinde yatay taşma yok. |
| Görsel varlık | Fotoğraf gerekmeyen teknik anlatım kodla üretildi. Sosyal paylaşım görselleri aynı tipografi ve akışın 1200×630 PNG çıktılarıdır. |

İlk ekran metin incelemesinde ana ürün vaadi, AOS adı, kısa mimari, iki CTA ve navigasyon kullanıcı kapsamına uygundur. Ek başarı metriği, indirme/kurulum CTA’sı veya canlı oturum iddiası yoktur. Görsel karşılaştırmada düzeltilmemiş maddi bir yerleşim sorunu saptanmadı; konseptteki modelin ürettiği içerik hataları tekrar edilmedi.
