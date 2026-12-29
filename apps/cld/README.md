# Bulut sağlayıcı maliyet karşılaştırması

`cld-aserdargun-com`, Türkiye'den satın alınabilen genel kullanıma açık bulut servislerini resmî kaynaklara dayalı, vergiler hariç USD maliyetleriyle karşılaştıran Türkçe bir karar destek uygulamasıdır. Katalog bir satış teklifi ya da satın alma garantisi değildir; tarihli bir araştırma fotoğrafıdır.

## Neler sunar?

- Altı hazır senaryo, görünür kapsam notları ve değiştirilebilir kullanım değerleriyle modellenen aylık tutarlar
- Resmî kaynağa, bölgeye, birime ve doğrulama tarihine bağlı USD karşılaştırması
- Azure ve Google Cloud odaklı; AWS ve Oracle Cloud'u da kapsayan ücretsiz katman görünümü
- Karşılaştırılabilir ve eksiksiz sonuçlarda en düşük ve ikinci en düşük fiyat etiketleri
- Sağlayıcı, kategori, bölge, ücretsiz kota ve güncellik filtreleri
- 30 günlük güncellik durumu; eksik/geçersiz değerleri sıfır ya da sıralanabilir fiyat kabul etmeyen veri sağlığı yaklaşımı
- **Öğren** bölümü: üniversite öğrencisi düzeyinde, görsellerle desteklenen, kalıcı kavramsal içerik (bulut bileşenleri, servis kategorileri, fiyatlandırma modelleri, bölge, sağlayıcı kartları, sözlük, bilgi testi, konu derinleştirme). Sıralı öğrenme yolu, “Öğrendim” işaretleme, kişisel notlar, flashcard modu ve sıralı ilerleme çubuğu tarayıcıda `localStorage` ile saklanır.

### Öğren bölümü

`#ogren` bölümü, fiyatları karşılaştırmadan önce kavramsal temel kurmak için tasarlanmıştır. Tüm görseller saf SVG olarak çizilir, dış kaynak/ikon seti gerektirmez. Dokuz alt başlıktan oluşur:

1. **Hızlı başlangıç** — Senaryo, sağlayıcı filtresi ve sonuç okuma adımları.
2. **Bulut bileşenleri** — On-prem / IaaS / PaaS / SaaS için sorumluluk payı piramidi (SVG) ve her katmanın kartı.
3. **Servis kategorileri** — Hesaplama, GPU, nesne depolama, yönetilen veritabanı, sunucusuz, CDN/ağ, Kubernetes. Her kategori için sekmeli anlatım: ne, ne zaman, benzetme, anahtar terimler, sık yapılan hata.
4. **Fiyatlandırma modelleri** — On-demand, Reserved, Spot, Savings Plan, Free tier kartları; her biri için güncel indirim iddiası taşımayan temsili tasarruf çubuğu.
5. **Bölge ve gecikme** — Ölçüm olmadığı açıkça belirtilen temsili bölge gecikmesi grafiği, egemenlik ve fiyat etkisi, yaygın inanış düzeltmesi.
6. **Sağlayıcı kartları** — Sekiz sağlayıcının her biri için tek cümle özet, “kime uygun?” ve imza özellik.
7. **Sözlük** — vCPU, RAM, egress, IOPS, SLA, konteyner gibi 12 temel terim; arama destekli kart listesi **ve flashcard modu** (terim/örnek çevirme, “Biliyorum / Tekrar” işaretleme, tekrar kuyruğu filtresi).
8. **Bilgi testi** — Yedi soruluk, geri bildirimli mini sınav; tüm sorular yanıtlanmadan “Değerlendir” devre dışı, sonuçta yeşil/kırmızı renk kodlu doğru/yanlış işaretleme ve açıklayıcı notlar.
9. **Konu derinleştirme** — Üç kısa yolculuk: Kubernetes’a giriş, Sunucusuz mimari desenleri, GPU / yapay zeka iş yükleri. Her biri için ön koşullar, 5 adımlı yolculuk, akış şeması, sık yapılan hata ve sonraki adım.

### Kişiselleştirme katmanı

`localStorage` üzerinde saklanan, tarayıcıya özel ilerleme durumu:

- **Sıralı öğrenme yolu** — Bölüm başında 9 adımlı yol haritası; aktif adım, önceki/sonraki düğmeleri, bölüm başına “X / Y öğrenildi” sayacı.
- **“Öğrendim” işaretleme** — Her kavram katmanı, kategori, fiyat modeli, sağlayıcı kartı, sözlük terimi ve derinleştirme kartı üzerinde. Bölüm başında toplam ilerleme yüzdesi görünür.
- **Flashcard modu** — Sözlük sekmesinde “Kart listesi / Flashcard modu” geçişi; her kart için “Tanımı göster → Biliyorum / Tekrar” akışı, tekrar kuyruğu filtresi.
- **Kişisel notlar** — Her ana bölümün altında “Kişisel notun” paneli; kelime sayacı, “Notu temizle” düğmesi. Deep-dive kartlarında inline not alanı.
- **Son ziyaret** — Sıralı yol haritasında “şu anki adım” otomatik kaydedilir; sayfa yenilense de geri yüklenir. Bozuk veya eski kayıtların geçerli notları korunur; geçersiz alanları güvenli varsayılanlara döner.

Tüm kişisel veriler tek bir `cld:learning:v1` `localStorage` anahtarı altında tutulur; sunucuya gönderilmez, başka tarayıcı/cihazla senkronize olmaz.

## Karar akışı

- Hazır senaryolardan iş yükünü seçin.
- Temel kullanım değerlerini ayarlayın; gerekirse gelişmiş kullanım ayarlarını açın.
- Karşılaştırılabilir ilk üç sonucu, fiyat farklarını ve veri güven sinyallerini okuyun.
- Seçtiğiniz sağlayıcıları yan yana karşılaştırın.
- Ayrıntılı teklif tablosunu yalnız gerektiğinde açın.
- Ücretsiz kullanım rehberinde süre, uygunluk ve aşım risklerini inceleyin.
- Satın almadan önce teklif, sağlayıcı ve metodoloji bölümlerindeki resmî kaynakları izleyin.

Ücretsiz katmanlar, kullanıcı uygunluğu açıkça seçilip hesaplamaya uygulanmadıkça yalnızca bilgi amaçlıdır. Arayüzde gösterilen toplamlar vergiler hariç genel liste fiyatı tahminleridir; taahhüt, sözleşme indirimi, destek ve lisans maliyetlerini içermez.

## Kapsam

Sağlayıcılar: **Azure, Google Cloud, AWS, Hetzner, Oracle Cloud, Cloudflare, DigitalOcean ve Vultr**.

Servis kategorileri:

- Hesaplama
- AI / GPU
- Nesne depolama
- Yönetilen veritabanı
- Sunucusuz
- CDN / ağ
- Kubernetes

Hazır senaryolar:

- Küçük web uygulaması
- API arka ucu
- Veritabanlı SaaS
- Statik site
- Yapay zeka GPU
- Yüksek trafikli uygulama

Kapsam, Türkiye'den bireysel veya kurumsal hesapla erişilebilen genel teklifler ve İstanbul'a görece yakın Avrupa bölgeleri üzerine kuruludur. Türkiye uygunluğu, araştırma tarihinde hesap açma ve ödeme yöntemlerine ilişkin resmî kanıt bulunması anlamına gelir; sağlayıcının hesabı kabul edeceğini, belirli bir bölgede kapasite bulunacağını veya ödemenin tamamlanacağını garanti etmez. Koşullu sağlayıcılarda Türkiye'ye özgü açık garanti yoktur.

Tüm karşılaştırmalar USD olarak gösterilir ve vergileri içermez. Kart/ödeme kuruluşu kur farkı, ödeme ücreti, destek planı, lisans, ek disk/IP, yedekleme ve teklif notlarında hariç bırakılan diğer fatura kalemleri gerçek maliyeti değiştirebilir.

## Yerelde çalıştırma

Gereksinimler: Node.js 22.12 veya üzeri ve npm 10.9.8.

```bash
npm ci
npm run dev
```

Kalite ve tarayıcı kontrolleri:

```bash
npm run check
npm run e2e
```

Canlı sürümün aynı tarayıcı senaryolarıyla doğrulanması için `CLD_E2E_BASE_URL=https://cld.aserdargun.com npm run e2e` kullanılır; bu kip yerel sunucu başlatmaz.

`npm run check`; kod kalitesi, birim/bileşen testleri, katalog doğrulaması ve üretim derlemesini birlikte çalıştırır.

Codex proje aksiyonları aynı repo komutlarına bağlıdır:

```bash
npm run dev:codex       # http://127.0.0.1:4173
npm run validate:codex
npm run stop:codex
```

## Veri yaklaşımı

Katalog çalışma zamanında fiyat API'lerine bağlanmaz. Fiyatlar, ücretsiz katmanlar, bölgeler, satın alma notları ve ECB döviz kuru sürümlü JSON dosyalarında tarihli olarak saklanır. Teknik ve ticari iddialarda yalnız sağlayıcının kendi resmî sayfaları/API'leri ile ECB kaynağı kabul edilir; üçüncü taraf fiyat siteleri kullanılmaz.

Sürekli çalışan işlem kaynakları ayda 730 saat üzerinden hesaplanır. Gösterilen tutarlar tam fatura değil, her senaryonun görünür kapsam notunda sayılan bileşenlerin modellenen aylık tutarıdır; seçilen tekliflerin kapsam ve hariçleri hem sıralama ayrıntılarında hem servis tablosunda gösterilir. Bir teklif senaryonun vCPU, RAM, depolama, trafik veya GPU VRAM gereksinimini karşılamıyorsa ayrıntılı tabloda kaynak fiyatı korunur fakat modellenen tutar üretilmez. Bölge filtresi teklif havuzunu hem sıralamada hem ayrıntılı tabloda birlikte daraltır; gerekli bir bölge kapatıldığında sağlayıcı seçili kalsa bile sonuç eksik ve doğrulanamaz olabilir. EUR fiyatlar özgün para birimi ve aylık üst sınırıyla korunur, geçerli tarihli ECB EUR→USD referans kuru ile çevrilir ve kur tarihi arayüzde gösterilir. Bir kayıt 30 günden eskiyse yeniden doğrulanmalı olarak işaretlenir. Eksik ya da yanlış sağlayıcıya/türe bağlı kaynak, eksik kur veya geçersiz fiyat hiçbir zaman `0 USD` sayılmaz ve sıralamaya girmez.

Ayrıntılar için [fiyat metodolojisini](docs/methodology.md) ve [veri güncelleme rehberini](docs/updating-data.md) okuyun.

## Yayın

`main` dalındaki doğrulanmış statik `dist/` çıktısı GitHub Actions ile Free Azure Static Web Apps kaynağına dağıtılır. Azure tarafından üretilen adres `https://black-field-04b19f003.7.azurestaticapps.net`, özel alan adı ise `https://cld.aserdargun.com` adresidir. Üretim workflow'u derleme öncesinde kilitli bağımlılık kurulumunu, kalite kontrollerini, katalog doğrulamasını, statik artefakt kontrolünü ve Playwright testlerini yeniden çalıştırır.

## Uyarı

Fiyatlar ve uygunluk koşulları sağlayıcılar tarafından değiştirilebilir. Son satın alma kararından önce arayüzdeki resmî kaynak, bölge, ölçüm birimi, doğrulama tarihi ve hariç tutulan bileşenler yeniden kontrol edilmelidir.

## Portföy ve güncellik sınırı

CLD, aserdargun.com öğrenme sisteminin bulut maliyeti aracıdır. LCL yerel çalıştırma koludur; DCL her ikisinin ortak karar laboratuvarıdır. WFM ve SWI paralel araştırma devamlarıdır. Bu bağlantılar fiyat, kişisel not veya senaryo aktarımı gerçekleştirmez. Bağlantı açıklamaları TR/EN sunulur; mevcut hesaplayıcı ve eğitim arayüzü Türkçedir. Tam İngilizce arayüz henüz uygulanmamıştır.

2026-09-21 içerik düzenlemesi, tüm katalog fiyatlarının yeniden doğrulandığı anlamına gelmez. Sürümlü fiyat fotoğrafı 2026-09-04 olarak korunur; kayıtların çoğunun doğrulama tarihi 2026-08-13’tür. Güncel kullanımda 30 günü aşan kayıtlar sıralanmaz. `validate:data` ve sabit tarihli tarayıcı testleri bu tarihli fotoğrafın bütünlüğünü sınar; güncel ticari doğrulama kanıtı değildir. `validate:data` ayrıca aynı 30 günlük pencereyi gerçek duvar saatine karşı sınar: pencere aşılmışsa hangi kaydın kaç gün gecikmeyle yeniden doğrulanması gerektiğini satır satır listeleyip hata koduyla durur. Güncel tarihle tarayıcı kontrolü ayrıca yapılmalıdır.

EUR dönüşümlerinde ECB kurunun tarihi ve kaynağı da kontrol edilir. 30 günden eski veya ileri tarihli kur, güncel bir EUR teklifini dahi USD sıralamasına sokamaz. Davranış sürümü 2026-09-21, eğitim içeriği sürümü 2026-09-21’dir. Mevcut arayüz senaryo dışa aktarımı sunmaz.

## Monorepo geçişi

Normal yayınlarda `npm run check` fiyat ve kur bilgilerinin son 30 gün içinde
doğrulanmış olmasını gerektirir. Eski kayıtlar sıralama dışında kalır.
Elle başlatılan `reproduce_import` seçeneği yalnızca 2b21b7de sürümünün yedi
dosyasını birebir geri yükleyebilir. Ek veya farklı bir dosya varsa işlem
durur. Bu işlem fiyatları, döviz kurlarını ve doğrulama tarihlerini yenilemez.
