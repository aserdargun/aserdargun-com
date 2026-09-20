# Sayısal model / Numerical model

## Kaynaklı ilişkiler ve DTR varsayımları

Pompa eğrisi, sistem eğrisi, benzerlik yasaları ve hidrolik güç ilişkileri Hydraulic Institute ve U.S. DOE kaynaklarıyla kontrol edildi. [Kaynaklar](SOURCES.md). Aşağıdaki **katsayılar ve geçiş dinamiği DTR’nin kurgusal eğitim modelidir**; gerçek pompa üretici verisi değildir.

DTR uses sourced pump/system relationships with invented educational coefficients and first-order response. The coefficients are not measured manufacturer data.

| Sembol  | Anlam / Meaning                                         | Nominal        | Birim / Unit  |
| ------- | ------------------------------------------------------- | -------------- | ------------- |
| Q       | Debi / flow                                             | 37.5 at s=0.85 | m³/h          |
| s       | Bağıl hız / relative speed                              | 0.85           | dimensionless |
| H₀      | Tam hız kapalı vana yüksekliği / reference shutoff head | 50             | m             |
| a       | Pompa eğrisi katsayısı / pump curve coefficient         | 0.008          | m/(m³/h)²     |
| R       | Yük direnci / system resistance                         | 0.012          | m/(m³/h)²     |
| Hstatic | Statik yük / static lift                                | 8              | m             |
| η       | Sabit pompa verimi / constant pump efficiency           | 0.72           | dimensionless |
| τ       | Eğitsel gevşeme sabiti / educational relaxation time    | 5              | s             |
| ρ       | Sabit su yoğunluğu / constant water density             | 1000           | kg/m³         |
| g       | Yerçekimi / gravity                                     | 9.80665        | m/s²          |

```text
Hp(Q,s) = H0 s² − a Q²
Hs(Q) = Hstatic + R Q²
Qeq = sqrt(max(0, (H0 s² − Hstatic)/(a+R)))
Q(t+dt) = Qeq + (Q(t) − Qeq) exp(−dt/τ)
Δp_bar = ρ g Hp / 100000
P_shaft_kW = ρ g (Q/3600) Hp / (η 1000)
E_shaft_kWh = sum(P_next_kW * dt / 3600)
```

H₀s²−aQ² eğrisi, sabit çapta başvuru eğrisine hız benzerliği uygulanarak elde edilir. `P ∝ s³` doğrudan yeni çalışma noktası hesabı olarak kullanılmaz; statik yük nedeniyle pompa ve sistem eğrisinin kesişimi yeniden hesaplanır.

Δp, pompa giriş/çıkış ölçüm kesitleri için hız ve kot farkları ihmal edilen eğitim yaklaşımıyla toplam basma yüksekliğinden hesaplanır. Hstatic devrenin yükünü temsil eder. Görsel şema ölçekli kot çizimi değildir. Güç **pompa mili gücüdür**; motor/sürücü kayıpları modellenmez. Enerji elektrik faturası veya gerçek enerji tasarrufu iddiası değildir.

The pressure conversion assumes negligible elevation/velocity differences across the pump measurement sections. Static lift is the circuit load; the diagram is not an elevation drawing. Power and energy refer to the shaft, excluding motor/drive losses.

## Zaman ve geçersiz durumlar

- Δt = 1 s; her adımda sabit katsayılar altında üstel debi çözümü. Enerji sağ uç dikdörtgen integrasyonudur, tam analitik enerji integrali değildir.
- Senaryo olayı `t_next >= 12 s` olan ilk güncellemede uygulanır. Böylece 12 s etiketi, yeni katsayıyla tamamlanan ilk adımı gösterir. Bu ayrık olay sözleşmesi süreç, test ve dışa aktarımla aynıdır.
- Süreç ve ikiz ilk durumda bağımsızdır: süreç denge noktasında; ikiz ilk sensör debisinde başlar. İkiz sonraki gözlemleri doğrudan durumuna zorlamaz; sapmayı kendi tahmin geçmişiyle karşılaştırır.
- Geçiş modeli basitleştirilmiş birinci derece gevşemedir. Geçiş sırasında pompa eğrisi ve sistem eğrisi anlık olarak kesişmek zorunda değildir; bu, tam hidrolik momentum/su darbesi modeli değildir.
- Hız %60–105, Q 0–65 m³/h, H 0–70 m. Kullanıcı H₀ hipotezi 35–60 m. η (0,1], R>0, a>0, τ>0. Sonlu olmayan veya desteklenmeyen sayısal durum hata üretir. Adayın hatası görünür neden olarak kaydedilir.
- `max(0, ...)` yalnızca ideal çekvalfin negatif ileri debiyi engelleyen fiziksel sınırıdır. Geçersiz hız veya parametre kırpılmaz.
- Oynatma aralığı 1000 / playbackRate ms; her çağrı aynı tek fiziksel adımı çalıştırır. Gizli sekmede tarayıcı yavaşlatması yalnızca duvar saati süresini uzatır; model zamanı atlamaz.
- 600 s koşu sınırı, 60 s tahmin ufku. Hesapla düğmesi aynı `stepRun` fonksiyonunu kalan adımlar kadar çağırır.

Fixed-step numerical reproducibility is verified, not continuous-time physical accuracy. The exponential relaxation is exact only for the assumed first-order equation with constant coefficients within each step; the energy quadrature is approximate.

## Sensör ve aktarım

Ayrı sensör fonksiyonu sürecin gerçek durumunu alır; seed, t ve kanal üzerinden deterministik gürültü üretir. Debi ±0.18 m³/h, basınç ±0.006 bar. Deterministik örnekler yaklaşık düzgün dağılımlıdır. Bunlar istatistiksel güven aralıkları değildir. Seed 2026 başlangıçtır; aynı seed/komutlar aynı kayıtları üretir.

Gözlem örnekleme zamanı, teslim zamanı, yaş ve kalite taşır. 12–23 s kesintide null; 24–35 s gecikmede beş saniye eski örnek; 36 s itibarıyla güncel veri. İkiz/öneri girdisinde yalnızca teslim edilmiş gözlem vardır. Gizli sensör tamponu öneriye verilmez. Grafikte null ve atlanan örnek zamanları çizgiyi keser. Yaş >2 s veya null varsa öneri ve uygulama engellenir.

## Adaylar, kısıtlar ve sonuç

Adaylar mevcut hız ±10 yüzde puanı ve koru seçeneğidir. Aralık dışı aday kırpılmadan elenir. Hepsi aynı ikiz durumu, ölçüm, model sürümü, t₀ ve 60 s ufkunu kullanır. Varsayım: model katsayıları ve aday komut sabit; gelecekteki gizli bozucu olay bilinmez.

Önce: geçerli model durumu, güncel ölçüm, tüm 60 adımda basınç ≤ kullanıcı sınırı, son Q hedef ±4 m³/h. Sonra: uygun adaylar arasında en düşük tahmini mil enerjisi; eşitlikte en küçük hız değişimi. Ağırlıklı puan yoktur. Uygun aday yoksa öneri null.

Onay yalnızca kaydedilen koşu, revizyon, t₀, P-101, öneri/model sürümü ve hıza aittir. Zaman, model, hedef, hipotez veya öneri değişimi onayı geçersizleştirir. Aday seçiminin değişmesi bekleyen onayı iptal eder. Uygula öncesi bağlar, veri ve eğitim aralığı yeniden denetlenir. İnsan onayı geçersiz adayı geçerli yapmaz.

Gerçekleşen sonuç, **simülatör gerçeğidir**, sensör verisi değildir. Tahmin ve sonuç `t₀+1 ... t₀+60` zamanlarında eşlenir. Her enerji kendi t₀ kümülatif değerinden fark alınarak hesaplanır. Yeni müdahale eski pencereyi keser; kısmi sonuç tamamlanmış sayılmaz. Bu gerçek tesis geçerlemesi veya endüstriyel emniyet sistemi değildir.
