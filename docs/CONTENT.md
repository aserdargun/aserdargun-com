# İçerik ve kanıt bakımı

`src/content.mjs` yapılandırılmış içeriğin tek kaynağıdır. `L(tr, en)` her kullanıcı açıklamasının iki dilini birlikte tutar. Ürün kodları ve bileşen kimlikleri çevrilmez.

- ArchitectureComponent: id, name, role, input, output, not, decision, source, status.
- ArchitectureRelation: id, from, to, label. Görünüm çizgisi gerçek ilişkinin aynı başlangıç ve bitiş bileşenine ulaşmalıdır.
- DesignDecision: id, title, body, source, status, date.
- Walkthrough: id, title, summary, steps. Her adım bileşen, açıklama, örnek kanıt ve gerekiyorsa insan kapısı taşır.
- CapabilityStatus: id, component, status, description, source, date, version, limitation.
- RoadmapMilestone: id, title, acceptance, evidence, status, source.
- SourceReference: id, file, title, date, availability, version.
- RepositoryLink: url, verified. Bilinmeyen adres null; boş/dummy link veya kurulum komutu yoktur.

## Yeni kanıt eklerken

Uygulama kanıtını ancak gerçek kaynağı, tarihi, ortamı, sürümü ve sınırları ile ekleyin. Önceki 2026-09-19 kaydını yeni bir başarının tarihiyle değiştirmeyin. Site testini runtime/model testi olarak etiketlemeyin. Yüzde ilerleme veya ölçülmemiş performans rakamı eklemeyin.

Güncel model özellikleri, lisansları veya backend gereksinimleri yayımlanacaksa birincil kaynağı yeniden doğrulayın; kontrol tarihini ve exact revision’ı kaydedin. Dosya boyutu VRAM değildir. Mevcut içerik bu ayrıntıları yayımlamaz.

Kişisel makine yollarını, token’ları, yerel port yapılandırmalarını veya gizli dosyaları `src/` ve `public/` içine taşımayın. Kaynak paketi otomatik kopyalayan bir build adımı yoktur. Bütünlük kaydı kamuya açık dosya URL’si anlamına gelmez.

Bir diagram düğümünü değiştirirken ilişkileri de güncelleyin. `npm run check` referansları, çizgi uçlarını ve düğüm içinden geçen hatları denetler. `npm run validate` sonrasında ekran görüntülerini ayrıca gözle inceleyin; otomatik test görsel muhakemenin yerine geçmez.
