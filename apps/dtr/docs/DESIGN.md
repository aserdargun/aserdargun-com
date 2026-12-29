# Görsel sistem / Visual system

Kullanıcı kapsamı: üç ayrı süreç–ikiz–karar alanı; numaralı altı senaryo; açık sensör yolu; ayrı insan onayı; karşılaştırma tablosu; TR/EN; mobil sıralı akış.

Image Gen ile tam laboratuvar ekranı kavramı üretildi. Bu görsel yalnızca tasarım referansıdır; kullanıcı onayına sunulması gereken bir yayın artefaktı veya uygulama içi çizim değildir. Gerçek şema ve grafikler erişilebilir SVG; bütün yazı ve kontroller HTML/React’tir. Çalışma sırasında görsel üretim veya dış servis çağrısı yoktur.

- Zemin `#111514`, panel `#191e1c`, sınır `#303c36`.
- Ana eylem/sensör lime `#c6f36b`; ikiz/tahmin cyan `#72dadd`; isteğe bağlı süreç gerçeği amber `#ecb988`.
- Yerel sans-serif tipografi; sayısal veriler sistem monospace. Dış font bağımlılığı yok.
- Ölçülü 4–7 px köşeler; her işlevsel katman kendi çerçevesinde.
- Üst yol: süreç → sensör/ölçüm → ikiz tahmini → öneri → insan kararı.
- Alt dönüş yolu: seçili aday → onay + yeniden sınır kontrolü → yalnızca simülasyon.
- Desktop üç kolon; tablet iki+bir; mobil sıralı üç panel. Geniş tablo kendi kaydırılabilir alanında kalır.
- 0–65 m³/h ortak grafik ölçeği, t(s) ekseni, çizgi tipi/renk lejandı; eksik zamanlarda çizgi kesilir.

Kavramdan bilinçli düzeltmeler: görseldeki örnek veriler hesaplanmış veriyle değiştirildi; kW/kWh ayrımı düzeltildi; temelsiz belirsizlik çubukları kaldırıldı. İşlev için senaryo mekanizması, veri yaşı, ayrı onay/uygulama, kaynaklar, geçmiş ve gerçek sonuç alanları eklendi. Uzun sayfanın altındaki sonuç/kayıt alanları kavramın aynı renk, tipografi ve panel sistemiyle devam eder.

Klavye odağı görünür; native formlar ve semantik düğmeler; atlama bağlantısı, canlı durum mesajı, şema/grafik metinsel açıklaması, reduced-motion kuralı. Otomatik erişilebilirlik taraması veya ekran okuyucu ile tam denetim yapılmadıkça bu kapsamda uyumluluk sertifikası iddia edilmez.
