# Bilgisayar bilimini öğretmek için seçilen diller neleri kapsıyor?

**Kapsam güncellemesi, 3 Ekim 2026.** Bu yazı ilk on dilin öğretim açısından sunduğu olanakları değerlendiren bir görüş yazısıdır. Müfredat başarısı ölçülmedi. POL'de bugün **15 dil** yer alıyor. İlk on dile SQL, Haskell, OCaml, Prolog ve Datalog eklendi. 2–7. bölümler ilk on dili değerlendiriyor. Eklenen örneklerle kapsam genişlese de tam bir bilgisayar bilimi dersi için hâlâ eksikler var. Lisp makroları, aktör ve dizi tabanlı diller, donanım tanımlama dilleri ve ispat yardımcıları çalıştırılabilir örneklere dahil değil. Uygulamanın portföydeki yerini ve doğrulama sınırlarını [POL hakkında](index.html?lang=tr#/about) sayfasında bulabilirsiniz.

**Sayıların kontrolü, 3 Ekim 2026.** Uygulamayla dağıtılan veride `window.LANGUAGES` 15, `window.CONCEPTS` 12 kayıt içeriyor. Belgede 15 dil ve 25 alanın 12'si için kullanılan sayılarla uyumlu. Aynı cümledeki 15 dil sonucuyla çelişen `10 → 13` ifadesi ve son bölümdeki “on üç dil” ifadesi düzeltildi. Kapsam yüzdesi ölçülmedi. Kıyaslama, puan veya öğrenme sonucu yeniden hesaplanmadı.

**İlk on dil** — Assembly · C · C++ · Bash · Rust · Go · Java · C# · Python · JavaScript

**Bu seçim bilgisayar bilimini ne ölçüde kapsıyor?**

---

## 1. Genel değerlendirme

**İlk on dil sistem mühendisliği ve sektör gereksinimleri açısından çok güçlü. Bilgisayar bilimi açısından üç temel boşluk bırakıyor.**

Seçilen 25 alanı, bu dillerle hangi kavramların öğretilebileceğine göre değerlendirdik. Öğrenme çıktılarını sınamadık.

| Düzey | Alanlar | Sayı |
| --- | --- | --- |
| **Güçlü** | Algoritmalar, mimari, işletim sistemleri, derleyiciler, eşzamanlılık, dağıtık sistemler, ağlar, güvenlik ve düşük seviye, gömülü ve gerçek zamanlı sistemler, uygulamalı yapay zekâ ve makine öğrenmesi, yazılım mühendisliği, nesne yönelimli tasarım | **12** |
| **Yeterli** | Üstprogramlama, dillerin kökenleri, web ve insan-bilgisayar etkileşimi | **3** |
| **Zayıf** | Programlama dilleri kuramı ve tip sistemleri, işlevsel programlama, ilişkisel ve bildirimsel programlama, sayısal hesaplama, grafikler, simgesel yapay zekâ, veri mühendisliği | **7** |
| **Yok** | Biçimsel yöntemler ve doğrulama, mantıksal programlama, donanım tasarımı | **3** |

Eksikler belirli bir yerde toplanıyor. Bu seçim güçlü bir mühendislik temeli veriyor ama programlama yaklaşımlarının bir bölümünü dışarıda bırakıyor.

İlk on dilin seçiminde **iş bulma olanakları öne çıkıyor**. Birkaç dil aynı kavramları öğretirken bazı düşünme biçimlerinin kendine özgü hiçbir örneği yok.

---

## 2. İlk on dilin güçlü yanları

### 2.1 Bellek yönetimi stratejileri

Bu seçimin en değerli ve kolayca gözden kaçan özelliği, yalnızca on dil üzerinden çok farklı bellek modellerini inceleyebilmek.

| Model | Dil | Öğrettiği kavramlar |
| --- | --- | --- |
| Makineye doğrudan erişim | **Assembly** | Yazmaçlar, yığın çerçeveleri, çağrı kuralları ve derleyicinin ürettiği komutlar |
| Açık, elle yönetim | **C** | `malloc`/`free`, işaretçiler, aynı veriye farklı adlarla erişim, tampon taşmaları, tanımsız davranış |
| Kurallı elle yönetim | **C++** | RAII, yıkıcılar, taşıma semantiği, akıllı işaretçiler, ek maliyet getirmeyen soyutlama |
| Derleyicinin denetlediği sahiplik | **Rust** | Afin tipler, ödünç alma denetimi, yaşam süreleri, `Send`/`Sync`, çöp toplayıcısız güvenlik |
| İz sürerek çöp toplama | **Go, Java, C#** | Kuşaklara göre toplama, uygulamayı durduran ve eşzamanlı çalışan toplayıcılar, bellek ayırma baskısı |
| Başvuru sayımı ve döngüsel çöp toplama | **CPython** | Başvuruların ömrü, döngüler ve uygulamaya göre değişen toplama zamanı |
| Örtük bellek ayırma ve yönetim | **JavaScript** | Çöp toplama duraklamaları, gizli sınıflar, kapanışların bellekte veri tutma nedeni |

Çoğu programlama dersinde bu kadar çok yaklaşımı yan yana görmek güç. Donanımdan öbek belleğe kadar her katmanda “Çalışma ortamı verimle ne yapıyor?” sorusunu yanıtlayabilirsiniz. **Bu çeşitliliği koruyun.**

### 2.2 Dillerin nasıl çalıştığı

| Strateji | Dil |
| --- | --- |
| Makine komutlarına doğrudan çeviri | Assembly |
| Çalıştırma öncesinde yerel koda derleme (AOT) | C, C++, Rust, Go |
| Bayt kodu ve çalışma anında derleme (JIT) | Java, C# |
| Yorumlayıcı ve JIT | JavaScript |
| Yorumlayıcı | Python, Bash |

Gerçek çıktıları karşılaştırarak derleme, yorumlama, JIT ısınma süresi, bayt kodu tasarımı ve AOT'nin artı ve eksilerini inceleyebilirsiniz. Bu dillerle bir derleyiciler dersi kurulabilir.

### 2.3 Tip sistemlerinin çeşitliliği

| Mekanizma | Dil |
| --- | --- |
| Tipsiz | Assembly |
| Zayıf tipleme, güvensiz tip dönüşümleri | C |
| Ada dayalı tipler, alt tipleme, şablonlar | C++ |
| Ada dayalı tipler, alt tipleme, silme yoluyla jenerikler | Java |
| Ada dayalı tipler, çalışma anında korunan jenerikler, değer tipleri | C# |
| Yapısal arayüzler, hızlı derleme | Go |
| Afin tipler, özellikler (trait), null değerinin yokluğu | Rust |
| Dinamik ve davranışa dayalı tipleme (duck typing) | Python |
| Dinamik, prototip tabanlı, örtük tip dönüşümlü | JavaScript |

Yalnızca jeneriklerde bile dört yaklaşım karşılaştırılabilir. C++ şablonları, Java'nın tip silmesi, C#'ın tip bilgisini koruması ve Go'nun bellek yerleşimine göre ortak kod üretmesi (GC-shape stencilling) çoğu müfredatta bir arada işlenmez.

### 2.4 Eşzamanlılık modelleri

İş parçacıkları ve kilitler (C++, Java, C#), `async`/`await` (JS, C#, Rust, Python), goroutine ve kanallar üzerinden CSP (Go), sanal iş parçacıkları (Java 21 ve sonrası), olay döngüsü (JS) ve süreç düzeyinde paralellik (Bash, C'de `fork`) pratikte karşılaşılan modellerin büyük bölümünü kapsar.

---

## 3. Her dilin kendine özgü katkısı

Bu karşılaştırma, ilk on dilden hangilerini çıkardığınızda neleri kaybedeceğinizi gösterir.

| Dil | Özgün katkısı | Diğer diller bu katkıyı karşılar mı? |
| --- | --- | --- |
| **Assembly** | Komut getirme, çözme ve yürütme döngüsü, yazmaçlar, yığın düzeni, ABI, tersine mühendislik ve düşük seviyeli güvenlik | **Hayır** |
| **C** | Taşınabilir makine modeli, işaretçiler, tanımsız davranış, elle bellek yönetimi ve dillerin ortak ikili arayüzü (ABI) | **Hayır** |
| **C++** | Ek maliyetsiz soyutlama, şablonlar ve kavramlar, RAII, çoklu kalıtım, taşıma semantiği, yalnızca kullanılan özelliğin maliyetini üstlenme ilkesi | Rust kısmen karşılar |
| **Rust** | Sahiplik, ödünç alma, afin tipler, `Send`/`Sync`, çöp toplayıcısız güvenlik, özelliklerle (trait) davranış tanımlama | C++ kısmen karşılar. Güvenlik modeli özgündür. |
| **Go** | CSP eşzamanlılığı, küçük dilbilgisi, sanal makinesiz çöp toplama, saniyenin altında derleme süreleri ve arayüzleri örtük karşılama | **Hayır** |
| **Java** | Endüstriyel ölçekte ada dayalı nesne yönelimi, çok dilli JVM platformu, sanal iş parçacıkları ve denetlenen istisnalar | C# kısmen karşılar |
| **C#** | Yönetilen bir çalışma ortamı üzerinde denetim, LINQ, ifade ağaçları, özel değer tipleri, dilde yerleşik `async` ve kaynak kod üreteçleri | Java kısmen karşılar |
| **Python** | Tasarım tercihi olarak dinamik tipleme, davranışa dayalı tipleme, araçları bir araya getirme, yapay zekâ ve veri ekosistemi, okunaklı sözdizimi | **Hayır** |
| **JavaScript** | Olay döngüsü, temel soyutlama olarak kapanışlar, sınıf gerektirmeyen prototip tabanlı nesne yönelimi, uygulamanın tarayıcıda çalışması | **Hayır** |
| **Bash** | Süreç modeli, boru hatları, çıkış kodları, sinyaller, arayüz olarak dosyalar ve küçük araçları birleştirme | **Hayır** |

---

## 4. Tekrarlanan konular

On dilin bazıları aynı konuyu öğretiyor.

**Java ve C# birbirine çok yakın.** İkisi de statik tipli ve sınıf tabanlı. Çöp toplama, bayt kodu, JIT, arayüzler, jenerikler ve geniş standart kütüphaneler ikisinde de var. Bilgisayar bilimi öğrenirken birinden diğerine geçmek çoğu zaman mümkün. Tek bir dil seçilecekse C#'ta LINQ ile işlevsel bileşim, `struct` değer tipleri, `Span<T>`, `unsafe`, örüntü eşleme ve kaynak kod üreteçleri daha fazla konuya örnek sunar. Java'nın akademik kaynakları daha geniştir ve Android'de güçlü bir yeri vardır. **Birini iyice öğrenin. İkincisini işiniz gerektirdiğinde ekleyin.**

**C++ ile Rust'ın ortak yanı** çalışma anında ek maliyet getirmeyen soyutlamalar sunmaları. İkisini de öğrenmenin eğitim açısından yararı, programcının izlediği kurallarla derleyicinin zorunlu kıldığı güvenlik kurallarını karşılaştırmaktır. Aynı ana kavramın iki uygulamasına zaman ayırdığınızı hesaba katın.

**Sistem programlamaya dört dil ayrılmış.** Assembly → C → C++ → Rust çizgisi çalışma zamanınızın büyük bölümünü tek alana yöneltir. Assembly, C ve Rust üçlüsü daha kısa bir yol sunar. C++'ın ek değeri iş olanakları, şablonlar, çoklu kalıtım ve tanımlı davranışla tanımsız davranış arasındaki sınırı kendi kurallarıyla göstermesidir.

**Bash süreçleri birleştirmeyi öğretir.** Aritmetik ifadeleri, tamsayı nitelikleri ve dizileri destekler. Genişletme, tırnak kullanımı ve sözcüklere ayırma dikkat ister. Süreçleri, boru hatlarını ve çıkış durumunu öğretmek için yararlıdır. Genel veri yapıları ve tip sistemleri ayrı bir ders gerektirir.

### Sayıları nasıl yorumlamalı?

| Dil sayısı | Farklı düşünme biçimleri | Yaklaşım ailelerinin kapsamı |
| --- | --- | --- |
| **10** | Makine, sistem, yönetilen ortam, dinamik programlama dilleri ve kabuk programlama örnekleri kısmen örtüşür | Editoryal gruplama. Kapsamın tamamı sayılmadı veya ölçülmedi. |

---

## 5. Üç temel boşluk

İlk on dilde şu üç yaklaşımın yerini tam olarak dolduracak bir örnek yok.

### 5.1 Bildirimsel ve ilişkisel düşünme

*Eksik diller* — **SQL** (temel gereksinim), **Prolog** veya **Datalog** (isteğe bağlı ama değerli).

İlk on dilde genellikle makinenin işi *nasıl* yapacağını anlatırsınız. SQL ve Prolog ile *ne* istediğinizi belirtir, stratejiyi motora bırakırsınız. Programcı ile makine arasındaki bu farklı ilişki, birçok buyruklu dil kullanımdan kalkarken SQL'in 50 yıl boyunca varlığını sürdürmesinin nedenlerinden biridir.

**SQL, bilgisayar bilimi eğitiminin temel araçlarındandır.** İlişkisel cebir, küme semantiği, birleştirmeler, normalleştirme ve sorgu planlama temel konulardır. C# ile döngü yazmak, sorgu eniyilemesini öğretmeye yetmez. Veritabanı derslerinde bu kavramların ortak dili SQL'dir.

Prolog daha ileri bir bakış sağlar. Birleştirme (unification), geri izleme, bildirimsel arama ve programı mantıksal kısıtlar kümesi olarak ifade etme yolunu gösterir. Tip çıkarımı, teorem ispatı ve Rust, Java ile C#'taki örüntü eşleme gibi birleştirmeyle ilişkili özelliklerin anlaşılmasını da kolaylaştırır.

### 5.2 Temel yaklaşım olarak işlevsel programlama

*Eksik diller* — **Haskell**, **OCaml**, **Scheme/Racket** veya başka bir Lisp lehçesi.

Rust yineleyicileri, JavaScript kapanışları, Python'ın derlem ifadeleri (comprehensions), C# LINQ ve Java akışları işlevsel özellikler sunar. Bunlarla yüksek dereceli işlevleri kullanmayı öğrenirsiniz. Dil bütünüyle işlevsel programlama üzerine kurulduğunda ortaya çıkan tasarım kararlarını görmek için başka örnekler gerekir.

İlk on dil üzerinden incelemesi güç olan başlıca kavramlar şunlardır.

| Kavram | İlk on dilin sınırı |
| --- | --- |
| Saflık ve etki takibi | Rust ve JS'de yan etkiler mümkündür. Bu kümede yan etkiler tip düzeyinde genel olarak ayrılmaz. |
| Hindley–Milner tip çıkarımı | C++, Java, C# ve Go'nun jeneriklerinde tam Hindley–Milner çıkarımı yoktur. |
| Tembel değerlendirme | Varsayılan olarak tembel çalışan dil yoktur. Sonsuz veri yapıları ve ertelenmiş hesapların dil semantiğindeki rolü görünmez kalır. |
| Kuyruk çağrısı eniyilemesi | Rust ve Java bunu garanti etmez. Döngüyü özyinelemeyle yazarken yığın kullanımının sınırlı kalacağına güvenemezsiniz. |
| Monadlar ve do gösterimi | Girdi ve çıktıyı, durumu ve hataları birleştirilebilir kılan bu soyutlama Java ve C#'ta doğrudan görünmez. |
| Tip sınıfları ve arayüzler | Alt tiplemeye gerek kalmadan türe göre davranış seçmek, çok biçimlilik için farklı bir mekanizmadır. |
| Varsayılan olarak tek argümana dönüştürme (currying) ve kısmi uygulama | Çok argümanlı bir işlevi tek argümanlı işlevler dizisi olarak ele almak bu dillerde temel kural değildir. |
| Tasarımın merkezinde cebirsel veri tipleri | Rust'ın enum türleri bir fikir verir. Haskell ve OCaml'da tasarım bu türler üzerine kurulur. |

**Daha farklı bir düşünme biçimi için Haskell'i, uygulamaya ve iş olanaklarına yakın bir seçenek için OCaml'ı deneyin.** Haskell saf işlevleri ve yan etkileri yapısal olarak ayırır. OCaml, Hindley–Milner çıkarımını ve üzerine proje kurabileceğiniz bir derleyici araç zincirini öğretir. İkisi de boşluğu farklı yollarla kapatır.

### 5.3 Üstprogramlama ve kod ile verinin aynı yapıda olması

*Eksik diller* — **Common Lisp**, **Scheme**, **Clojure** veya **Janet** gibi bir Lisp dili.

C++ şablonları ve Rust makrolarıyla derleme anında üstprogramlama öğrenebilirsiniz. Lisp'te ise kod ve veri aynı yapıyla temsil edilir (homoiconicity). Makro, veriyi alıp veriye dönüştüren bir işlevdir. Bu tasarım, kullanıcı düzeyinde yeni sözdizimi ve ad bağlama biçimleri eklemeye olanak tanır.

Böylece ayrıştırmayı, soyut sözdizimi ağaçlarını (AST) ve değerlendirmeyi içeriden öğrenirsiniz. Yorumlayıcı ve alana özgü dil yazmanın temellerini görür, Lisp'in yapay zekâ ve simgesel hesaplama tarihindeki yerini daha iyi anlarsınız.

---

## 6. İkinci öncelikli eksikler

| Eksik alan | Eklenebilecek dil | Gerekçe |
| --- | --- | --- |
| **Biçimsel yöntemler ve tip kuramı** | Coq/Rocq, Lean 4 veya Dafny | Curry–Howard karşılıklılığında tipler önermelere, programlar ispatlara karşılık gelir. İlk on dilin tip sistemleri bu ilişkiyi tam olarak ifade etmez. Açıklama eklenmiş koda benzeyen doğrulama yapısıyla Dafny iyi bir başlangıçtır. |
| **Aktör modeli ve hata toleransı** | Erlang veya Elixir | Go'da goroutine'ler belleği paylaşır ve yerleşik bir gözetim mekanizmaları yoktur. Erlang süreçleri yalıtır. Bir sürecin hata sonucu durup gözetim ağacı tarafından yeniden başlatılabilmesi ve dağıtık çalışmanın temel özellik olması, farklı bir çalışma ortamı anlayışı sunar. |
| **Donanım tasarımı** | Verilog/VHDL veya Chisel/Amaranth | İlk on dil yazılım odaklıdır. Donanım tanımlama dilleri, zamanlamayı ve aynı anda gerçekten çalışan devreleri düşünmeye zorlar. Mimariyi uygulamalı incelemek için gereklidir. |
| **Sayısal hesaplama** | Fortran veya Julia | NumPy, Fortran ve Julia sayısal yöntemleri öğretebilir. Hangi dil seçilirse seçilsin kayan nokta hatası, koşulluluk ve bellek yerleşimi için ayrı alıştırmalar gerekir. Popülerlik sayısal doğruluğu kanıtlamaz. |
| **Diziler ve veri paralelliği** | APL, J veya CUDA | İşlemi bütün bir dizi üzerinde tanımlayarak hesaplamaya farklı bir açıdan bakmayı sağlar. |
| **Saf nesne yönelimi** | Smalltalk (Pharo), Newspeak | Smalltalk'ta denetim akışı bile ileti göndererek kurulur (`ifTrue:ifFalse:`). Java, C# ve C++ ise `if` ve `while` ifadelerini dilin temel yapıları olarak sunar. |
| **Yığın tabanlı ve ardışık bileşimli diller** | Forth, PostScript | İfadelerin nasıl değerlendirildiğini yığın işlemleri üzerinden görmeyi sağlar. |

---

## 7. Önerilen dil seçimi

### İlk on dilin özellikle güçlü olduğu konular

Sistem programlama · işletim sistemleri · gömülü ve gerçek zamanlı sistemler · düşük seviyeli güvenlik · derleyiciler ve çalışma ortamlarının gerçekleştirilmesi · eşzamanlı ve dağıtık sistemler · yazılım mühendisliği uygulamaları · uygulamalı makine öğrenmesi · sektörde geniş iş olanakları.

### İlk on dilin yetersiz kaldığı konular

Programlama dilleri kuramı · tip sistemleri · bir disiplin olarak işlevsel programlama · veritabanları ve bildirimsel sorgular · biçimsel doğrulama · simgesel yapay zekâ · sayısal analiz · grafik ve gölgelendirici geliştirme · donanım düzeyinde mimari.

### En az üç ek dille kapsamı genişletmek

| Öncelik | Eklenecek dil | Tamamladığı alan |
| --- | --- | --- |
| **1** | **SQL** | İlişkisel ve bildirimsel düşünme, küme semantiği, sorgu planlama. Temel gereksinim. |
| **2** | **Haskell** veya **OCaml** | Saflık, tip çıkarımı, tembel değerlendirme, kuyruk çağrısı eniyilemesi, monadlar, cebirsel veri tipleri, tip sınıfları |
| **3** | **Prolog** veya **Datalog** | Mantıksal programlama, birleştirme, geri izleme, bildirimsel arama |

**10 dilden 15 dile geçmek** örneklenen yaklaşımları çoğalttı. POL'e SQL ile birlikte iki işlevsel ve iki mantıksal dilin tamamı eklendi. Kodla veriyi aynı yapıda işleyen makrolar, aktörler, dizi programlama ve biçimsel doğrulama hâlâ kapsam dışında.

### Daha kısa bir liste gerekiyorsa

**8 dil** kavramsal bir temel oluşturabilir. Assembly, C, Rust *veya* C++, Go, Java *veya* C#, Python, JavaScript ve Bash.

**C++ ile Rust** ve **Java ile C#** ikililerinin her birinden tek bir dil seçebilirsiniz. Seçtiğiniz dili iyi öğrenip diğerine iş gereksinimleriniz doğrultusunda geçin.

### Her kavram için bir dil

| Dil | Ana kavram |
| --- | --- |
| Assembly | Makine ve uygulama ikili arayüzü (ABI) |
| C | İşaretçiler, elle bellek yönetimi, tanımsız davranış, işletim sistemi arayüzü |
| C++ | Ek maliyetsiz soyutlama, şablonlar, RAII, taşıma semantiği |
| Rust | Sahiplik, ödünç alma, afin tipler, çöp toplayıcısız güvenlik |
| Go | CSP eşzamanlılığı, tasarımda sadelik, sanal makinesiz çöp toplama |
| Java | Endüstriyel ölçekte ada dayalı nesne yönelimi, JVM platformu |
| C# | Yönetilen bir çalışma ortamında farklı yaklaşımlar, LINQ, değer tipleri |
| Python | Dinamik ve davranışa dayalı tipleme, ekosistemden yararlanma, araçları birleştirme |
| JavaScript | Olay döngüsü, kapanışlar, prototip tabanlı nesne yönelimi, tarayıcı |
| Bash | Süreçler, boru hatları, sinyaller, küçük araçları birleştirme |
| *+ SQL* | *Bildirimsel, küme tabanlı ve ilişkisel düşünme* |
| *+ Haskell veya OCaml* | *Temel yaklaşım olarak işlevsel programlama* |
| *+ Prolog veya Datalog* | *Mantıksal programlama ve bildirimsel arama* |

---

## 8. Dil seçiminin tek başına çözemediği konular

**Bilgisayar bilimi öğrenmek için dil bilgisi tek başına yetmez.** Otomatlar ve hesaplanabilirlik, karmaşıklık kuramı, algoritmalar ve ispat teknikleri, olasılık, doğrusal cebir, ayrık matematik, bilgi kuramı ve tip kuramı matematiksel temellere dayanır. On beş dilin tamamını iyi bilen biri de asimptotik davranışı çözümlemeyi ve bir değişmezi ispatlamayı ayrıca öğrenmelidir.

Programlama dilleri soyut kavramların **çalışırken nasıl göründüğünü** gösterir. Assembly ve C ile makineyi, C++ ve Rust ile soyutlama katmanını, Go, Java ve C# ile yönetilen ortamı, Python ve JavaScript ile dinamik katmanı, Bash ile sistem arayüzünü inceleyebilirsiniz. SQL, bir işlevsel dil ve bir mantıksal dil ekleyerek daha fazla yaklaşımı somutlaştırabilirsiniz. Bazı önemli alanlar yine açık kalacaktır.

---

## 9. Sonuç

| Soru | Yanıt |
| --- | --- |
| Bu seçim iyi mi? | **Evet, belirtilen sistem ve karşılaştırma hedefleri için güçlü.** |
| Neye öncelik veriyor? | İş olanaklarına ve sistem mühendisliğine. Programlama yaklaşımlarının çeşitliliği daha sınırlı. |
| İlk on dilde ne eksik? | Bildirimsel ve ilişkisel yaklaşım, işlevsel programlamanın temelleri, mantıksal programlama, kod ile verinin aynı yapıda temsil edildiği üstprogramlama. |
| En büyük tekrar nerede? | Java ↔ C# ve daha az ölçüde C++ ↔ Rust. |
| En az eklemeyle en büyük kazanım nasıl sağlanır? | **Önce SQL, ardından Haskell veya OCaml, sonra Prolog.** |
| Herhangi bir dili çıkarmalı mıyız? | Öğrenme amacıyla gerek yok. Bash'i başlı başına bir dil olarak ne kadar ayrıntılı çalışacağınız tartışılabilir. Araç olarak değeri yerini haklı çıkarır. |
| Kapsam puanı nedir? | İlk on dil için 25 alanın 12'si güçlü olarak değerlendirildi. Bu bir editoryal sınıflandırmadır. Kapsam yüzdesi veya öğrenme başarısı ölçülmedi. |

*İlk değerlendirme 17 Eylül 2026'da derlendi. Kapsam ve teknik anlatım 21 Eylül 2026'da güncellendi. [Programlama dilleri kataloğu](programming-languages.tr.md) ile birlikte okunabilir.*
