# Seçilmiş programlama dilleri kataloğu

Bu katalog, POL ve aserdargun.com öğrenme sistemi için dilleri, lehçeleri, alana özgü dilleri (DSL) ve ilişkili araçları bir araya getirir. Bir aracın listede yer alması, kurulumunun sınandığını ya da bakımının sürdüğünü göstermez.

**İnceleme tarihi 21 Eylül 2026.** Eylül ayının TIOBE tabloları [yayıncının dizininden](https://www.tiobe.com/tiobe-index/) kontrol edildi. Sıralamalar, belirli bir tarihteki popülerliği gösterir. Dil kalitesini ya da pazar payını ölçmez. Tarihsel ve deneysel projelerin platformlarını, lisanslarını ve sürümlerini ayrı ayrı incelemek gerekir.

**2 Ocak 2027 tarihli POL güncellemesi.** POL, 16 dilde aynı 13 görevi karşılaştırır. [Blood 0.0.30](https://github.com/anomalyco/blood/releases/tag/v0.0.30) örnekleri sahiplik, hizmetler ve hata bildirimlerini gösterir. Bu ekleme aşağıdaki tarihsel sıralamaları değiştirmez.

---

## 1. Önce “tüm diller” ifadesini tanımlayalım

“Hâlâ kullanılabilen tüm programlama dilleri” için tek bir sayı vermek güç. Hangi dilleri sayacağımızı nasıl belirlediğimize göre sonuç değişir.

| Soru | Sayı | Kaynak |
| --- | --- | --- |
| Bugüne kadar kaç dil belgelendi? | **~8.945** | Historical Encyclopedia of Programming Languages (HOPL) |
| Güncel dizinlerde kaç tanınmış dil var? | **~700** | Wikipedia, *List of programming languages* (işaretleme dilleri ve ezoterik diller hariç) |
| Kaç dilin popülerliği ölçülebiliyor? | **100** | TIOBE ilk 50'yi sıralayıp 50 dil daha listeliyor. İzlediği dil sayısı daha fazla. |
| Kaç dil sanayide düzenli kullanılıyor? | **~50–100** | Editoryal tahmin. Kaynaklar arasında ortak bir ölçüm yok. |
| Kaç dil yaygın kabul ediliyor? | **~20** | Sıralamalara göre değişen yaklaşık sayı |

**Binlerce dil var. Birkaç yüzünü pratikte kullanmak mümkün. Birkaç düzinesi ticari açıdan öne çıkıyor.**

Belirli bir proje için **kullanılabilirliği** iki ölçüte göre denetleyin.

1. Resmî ya da açık kaynaklı bir dil uygulamasını bugün indirip çalıştırabiliyor musunuz?
2. En az bir üretici destek veriyor mu, bir standart kuruluşu dili güncel tutuyor mu, etkin bir topluluk sürüm çıkarıyor mu veya bir paket ya da modül ekosistemi bu dile dayanıyor mu?

Tarihsel bölüm, araştırmaya başlamak için bir listedir. Her projenin bu iki ölçütü karşıladığı doğrulanmadı. “Eski” etiketi tek başına güncel destek ya da kolay kurulum hakkında bilgi vermez.

**İşaretler**

| İşaret | Anlamı |
| --- | --- |
| ● | Yaygın. Sanayide ya da belirli bir platformda yoğun kullanım |
| ◐ | Yerleşik uzmanlık alanı. Belirli bir alanda sürekli kullanım |
| ○ | Eski ve bakımı süren. Kritik sistemlerde kullanılan ve güncelleme alan diller |
| ✦ | Yükselen. 2015 sonrasında ortaya çıkan veya bu dönemde hızla benimsenen diller |

---

## 2. İlk 20 dil (TIOBE, Eylül 2026)

| # | Dil | Puan | Kullanım alanları ve kalıcılık nedenleri |
| --- | --- | --- | --- |
| 1 | **Python** | 17.76% | Yapay zekâ, veri bilimi, betikler, sunucu tarafı ve eğitim. En büyük tekil ekosistem. |
| 2 | **C** | 10.28% | İşletim sistemleri, çekirdekler, aygıt yazılımları, gömülü sistemler ve dil çalışma ortamları. |
| 3 | **C++** | 8.67% | Oyunlar, tarayıcılar, alım satım, CAD, HPC, LLVM ve performansın kritik olduğu işler. |
| 4 | **Java** | 7.54% | Kurumsal sunucu yazılımları, Android ve büyük veri altyapısı. |
| 5 | **C#** | 4.22% | .NET hizmetleri, Windows uygulamaları ve Unity oyunları. TIOBE'nin 2025'te yılın dili seçtiği dil. |
| 6 | **JavaScript** | 2.76% | Tüm tarayıcıların yerleşik olarak desteklediği tek dil. Sunucularda Node, Deno ve Bun ile çalışır. |
| 7 | **Visual Basic** | 2.55% | Windows iş uygulamaları ve Office/VBA otomasyonu. |
| 8 | **SQL** | 2.16% | İlişkisel sistemlerin temelindeki ortak veri dili. |
| 9 | **R** | 1.69% | İstatistik, biyoistatistik, epidemiyoloji ve akademik araştırma. |
| 10 | **Rust** | 1.34% | Sahiplik ve ödünç alma ile sistem programlama. Güvenlik güvenceleri, güvenli olmayan kodun da sözleşmelerine uymasına bağlıdır. |
| 11 | **Fortran** | 1.24% | Yüksek başarımlı sayısal hesaplama, hava ve iklim modelleri, fizik simülasyonları. |
| 12 | **Go** | 1.10% | Bulut altyapısı, mikro hizmetler, komut satırı araçları ve Kubernetes ekosistemi. |
| 13 | **Delphi / Object Pascal** | 1.08% | Windows masaüstü ve iş uygulamaları. Satışı ve güncellemeleri sürüyor. |
| 14 | **PHP** | 1.04% | Mevcut web sitelerinin çok büyük bölümü (WordPress, Laravel, Symfony). |
| 15 | **Scratch** | 0.99% | Blok tabanlı öğretim dili. İlk ve ortaöğretimde çok yaygın. |
| 16 | **Assembly** | 0.89% | Önyükleyiciler, aygıt sürücüleri, kriptografi, tersine mühendislik ve eğitim. |
| 17 | **Ada** | 0.85% | Emniyet açısından kritik havacılık, demiryolu, savunma ve tıp uygulamaları. 2026'da ilk 20'ye döndü. |
| 18 | **Swift** | 0.83% | Apple platformları (iOS, macOS, watchOS, visionOS). |
| 19 | **Objective-C** | 0.81% | Mevcut Apple ve kurumsal yazılım projeleri. Bu dil de ilk 20'ye döndü. |
| 20 | **COBOL** | 0.78% | Bankacılık, sigorta, bordro ve kamu. Canlı sistemlerde yüz milyarlarca satır kod. |

### Sıralamaları nasıl okumalı?

Kaynaklar farklı verileri ölçtüğü için sonuçları büyük ölçüde değişebilir. Her sıralamayı ölçütleriyle birlikte değerlendirin.

- **TIOBE**, arama motoru sonuçlarını, kursları ve üretici varlığını sayar. TypeScript burada 39. sırada. **GitHub Octoverse 2025**, Ağustos 2025'teki aylık etkin katkıcı sayısına göre **TypeScript'i birinci, Python'ı ikinci** sıraya koydu.
- **Stack Overflow 2025** anketinde Python kullanımı bir yılda 7 yüzde puan arttı. Yanıt sayıları soruya göre değişiyor. **En beğenilen dil Rust (%72)** oldu. Ardından Gleam (%70), Elixir (%66) ve Zig (%64) geldi.
- **IEEE Spectrum**, arama trafiğini, Stack Exchange sorularını, GitHub etkinliğini ve akademik makaleleri birlikte değerlendirir.

Bu kaynaklarda **Python, JavaScript/TypeScript, C ailesi, Java, C#, Go ve Rust** düzenli olarak öne çıkar. Diğer dillerin önemi uygulama alanına bağlıdır.

---

## 3. Aynı dizinde 21–50. sıralar

| # | Dil | Puan | Kullanım alanı |
| --- | --- | --- | --- |
| 21 | Julia ✦ | 0.74% | Bilimsel hesaplama, sayısal performans ve diferansiyel denklemler. |
| 22 | Ruby ◐ | 0.73% | Rails web uygulamaları, DevOps araçları ve betikler. |
| 23 | Perl ○ | 0.70% | Biyoinformatik, metin işleme ve çok büyük eski kod tabanları. |
| 24 | SAS ◐ | 0.70% | İlaç, bankacılık ve sigortacılık gibi düzenlemeye tabi sektörlerde istatistik. |
| 25 | Classic Visual Basic ○ | 0.68% | VB6 döneminden kalan, kurulu ve bakımı süren iş yazılımları. |
| 26 | Kotlin ◐✦ | 0.67% | Android için tercih edilen dil. JVM sunucularında ve çok platformlu projelerde de kullanılır. |
| 27 | MATLAB ◐ | 0.61% | Mühendislik, kontrol sistemleri, sinyal işleme ve akademi. |
| 28 | Caml (OCaml) ◐ | 0.60% | Derleyiciler, alım satım, biçimsel yöntemler ve Jane Street'in yazılım altyapısı. |
| 29 | Prolog ◐ | 0.60% | Mantıksal programlama, kural motorları, doğal dil işleme ve çizelgeleme. |
| 30 | GML ◐ | 0.59% | GameMaker'ın betik dili. Bağımsız oyunlarda geniş kullanım. |
| 31 | Lua ◐ | 0.57% | Oyunlar, Neovim, Redis, Nginx ve yönlendiricilerde gömülü betikler. |
| 32 | PowerShell ● | 0.49% | Windows ve platformlar arası otomasyon için Microsoft'un kabuk dili. |
| 33 | D ◐ | 0.47% | İsteğe bağlı çöp toplama ile sistem programlama. Bakımı sürüyor. |
| 34 | PL/SQL ● | 0.46% | Oracle veritabanı işlemleri. Kurumsal yazılımlarda köklü bir yeri var. |
| 35 | ABAP ○ | 0.46% | SAP ERP özelleştirmeleri. Büyük SAP kurulumlarında ihtiyaç duyulur. |
| 36 | Transact-SQL ● | 0.46% | Microsoft SQL Server lehçesi ve yordamsal uzantıları. |
| 37 | VBScript ○ | 0.46% | Eski Windows yönetim araçları. Kullanımdan kaldırılma sürecinde olsa da hâlâ mevcut. |
| 38 | OCaml ◐ | 0.43% | Caml maddesine de bakın. Yerel kod performansıyla tip güvenli işlevsel programlama. |
| 39 | TypeScript ●✦ | 0.43% | Tipli JavaScript. **Ağustos 2025'te aylık etkin katkıcı sayısına göre birinci.** |
| 40 | Zig ✦ | 0.43% | C'ye seçenek, çapraz derleme araç zinciri ve Bun'ın derleyicisi. |
| 41 | Dart ◐ | 0.43% | Flutter ile platformlar arası mobil ve masaüstü yazılım geliştirme. |
| 42 | X++ ○ | 0.42% | Microsoft Dynamics 365 ERP genişletme dili. |
| 43 | Lisp ◐ | 0.42% | Common Lisp, Scheme, Emacs Lisp ve Clojure ailesinin kökü. |
| 44 | Scala ◐ | 0.39% | JVM üzerinde işlevsel ve nesne yönelimli programlama. Spark'ın ana dili. |
| 45 | LabVIEW ◐ | 0.37% | Ölçüm cihazları ve test düzenekleri için görsel veri akışı. |
| 46 | Ladder Logic ● | 0.34% | Endüstriyel otomasyon için PLC programlama. |
| 47 | VHDL ◐ | 0.32% | FPGA ve ASIC tasarımı (bkz. §8). |
| 48 | XSLT ◐ | 0.31% | XML dönüşümleri. Yayıncılık ve kamuda temel görevler üstleniyor. |
| 49 | Haskell ◐ | 0.30% | Saf işlevsel programlama, derleyiciler, finans ve doğrulama. |
| 50 | (Visual) FoxPro ○ | 0.30% | xBase dönemi veritabanı uygulamaları. Hâlâ yama alıyor ve işletmelerde kullanılıyor. |

---

## 4. 51–100. sıralar

Yayıncı bu 50 dili alfabetik olarak listeler ve tek tek sıra numarası vermez. Listeyi [ilgili ayın dizininde](https://www.tiobe.com/tiobe-index/) bulabilirsiniz. Aşağıdaki grupları kullanım alanlarına göre biz oluşturduk. Bunlar dizindeki sıralamanın devamı sayılmaz.

---

## 5. Kullanım alanlarına göre seçilmiş diller

### 5.1 Yaygın genel amaçlı diller ●

C, C++, C#, Java, Python, JavaScript, TypeScript, Go, Rust, Swift, Kotlin, PHP, Ruby, Dart, Scala, Elixir, Perl, Lua, R, Julia, Visual Basic (.NET), Delphi/Object Pascal, D, Nim, Crystal ✦, Zig ✦, Odin ✦, V ✦, Haxe ◐, Groovy ◐.

### 5.2 Sistemler, düşük seviye ve performans ◐

Rust, Zig, C, C++, D, Ada, Nim, Odin, Hare ✦, Carbon ✦ (Google'ın C++ ile birlikte çalışabilen deneyi), Vale ✦, Hylo ✦ (değiştirilebilir değer semantiği), Austral ✦, Pony ✦ (aktör modeli, yetenek tabanlı güvenlik), Modula-2 ○, Oberon ○, BCPL ○, Mesa ○, Cyclone ○, Jai ✦ (oyun odaklı, uzun beta dönemi), Beef ◐, Virgil ◐, V ✦, C3 ✦, Mojo ✦ (bkz. §5.10).

### 5.3 JVM ●

Java, Kotlin ✦, Scala, Groovy, Clojure ✦, JRuby, Jython, Ceylon ○, Fantom ◐, Xtend ○, Gosu ○, Eta ○, Frege ○.

### 5.4 .NET / Microsoft ●

C#, F#, Visual Basic .NET, IronPython, IronRuby ○, PowerShell, C++/CLI, X++ (Dynamics), AL ◐ (Business Central), DAX ◐ (Power BI / Analysis Services), Power Query M ◐, VBA ● (Office otomasyonu), VBScript ○, JScript ○, C# Script, Q# ◐ (kuantum).

### 5.5 Web ön yüzü ve tarayıcılar ●

JavaScript, TypeScript, CoffeeScript ○, Elm ◐, PureScript ◐, ReasonML/ReScript ◐, ClojureScript ◐, Dart (Flutter Web + derlenmiş JS), Haxe ◐, GWT ○, Scala.js, Fable ◐, Svelte derleyicisinin dil alt kümesi, WebAssembly metin biçimi ◐.

### 5.6 Sunucu tarafı ve arka uç betikleri ●

PHP, Python, Ruby, JavaScript/TypeScript (Node, Deno, Bun), Java, C#, Go, Elixir, Perl, ColdFusion/CFML ○, Hack ◐ (Meta), Crystal ✦, Laravel Blade benzeri alana özgü diller, Groovy, Kotlin.

### 5.7 Mobil uygulamalar ●

Swift (Apple), Objective-C ○ (eski Apple uygulamaları), Kotlin (Android), Java (eski Android uygulamaları), Dart (Flutter), C# (MAUI, Unity), JavaScript/TypeScript (React Native, Ionic), Lua (Corona/Solar2D), Haxe, Xamarin döneminden C# ○.

### 5.8 İşlevsel programlama ◐

Haskell, OCaml/Caml, Standard ML ○, F#, Elixir ✦, Erlang, Clojure ✦, Scheme, Racket, Common Lisp, genel olarak Lisp lehçeleri, Scala, Elm, PureScript, Gleam ✦ (tipli BEAM), Roc ✦, Grain ✦, Idris ◐ (bağımlı tipler), Agda ◐, Lean ◐, Unison ✦, Koka ◐, Eff ◐, Miranda ○, Hope ○, SASL ○, Curry ◐, Mercury ◐, Q ◐ (kdb+, dizi tabanlı işlevsel programlama), J ◐, APL ◐, Dyalog APL ◐.

### 5.9 Mantık, kısıtlar ve bildirimsel programlama ◐

Prolog, Datalog, Mercury, Answer Set Programming (Clingo, Potassco), Constraint Handling Rules, MiniZinc ◐, Picat ◐, Oz/Mozart ○, Gödel ○, SQL-PSMs, CLIPS ◐ (uzman sistemler), Jess ○, Drools kural dili ◐, XSLT, XQuery, OPL (IBM ILOG CPLEX için eniyileme modelleri).

### 5.10 Yapay zekâ, makine öğrenmesi ve tensör dilleri ✦

Python (en yaygın dil), Mojo ✦ (inceleme sırasında resmî belgelerde 1.1.0 sürümü yer alıyordu, sürüm ve kararlılık politikasına bakın), R, Julia, CUDA C/C++ ◐, Triton ◐ (OpenAI'ın GPU çekirdek dili), OpenCL C ◐, SYCL ◐, Halide ◐, JAX ile ilişkili alana özgü diller, TensorFlow Graph/MLIR lehçeleri ◐, Stan ◐ (olasılıksal modelleme), PyMC ve Pyro kütüphanelerindeki model tanımlama dilleri, Prolog (simgesel yapay zekâ), Lisp ○ (yapay zekânın ilk dönemleri), Cython ◐, Numba IR ◐, Max/MSP ◐ ve Pure Data ◐ (ses tabanlı makine öğrenmesi ve yaratıcı çalışmalar).

### 5.11 Bilimsel ve sayısal hesaplama, istatistik ●

Fortran (69 yıl sonra hâlâ ilk 15'te), MATLAB, R, Julia, SAS, Stata ◐ (kendi ado/mata dili), SPSS Syntax ◐, Mathematica / Wolfram Language ◐, Maple ◐, IDL ◐, Octave ◐ (MATLAB uyumlu), Scilab ◐, Modelica ◐ (çok alanlı fiziksel modelleme), Simulink blok şemaları ● (başlı başına bir görsel dil), GPSS ○, Simula ○ (ilk nesne yönelimli dil), Chapel ◐ (paralel yüksek başarımlı hesaplama), Coarray Fortran ◐, UPC ○, Fortress ○, X10 ○.

### 5.12 Veri mühendisliği, büyük veri ve sorgular ◐

SQL, PL/SQL, Transact-SQL, PL/pgSQL, MySQL saklı yordamları, BigQuery SQL (GoogleSQL), Snowflake SQL + Snowflake Scripting, Spark SQL, HiveQL ○, Pig Latin ○ (desteği sürüyor), KQL ◐ (Kusto/Azure Data Explorer), DAX ◐, MDX ◐, Power Query M ◐, Cypher ◐ (çizgeler, Neo4j), Gremlin ◐, SPARQL ◐ (RDF), GraphQL ◐ (sorgu dili), Datalog ◐, Q ◐ (kdb+), K ◐, ABAP (SAP veri katmanı), XQuery, jq ◐ (JSON dönüşümü), JSONPath tabanlı diller, Avro/Protobuf arayüz tanımlama dilleri ◐, dbt Jinja-SQL ◐.

### 5.13 GPU, yüksek başarımlı hesaplama ve paralellik ◐

CUDA C/C++, OpenCL C, SYCL, HIP ◐ (AMD), Triton, Chapel, eş dizili Fortran, OpenACC/OpenMP yönergeleri (pragma dilleri), NESL ○, Cilk ○, Legion ◐, Regent ◐, Julia GPU çekirdekleri, Metal Shading Language ◐, DirectCompute HLSL ◐, WebGPU WGSL ◐.

### 5.14 Gömülü, gerçek zamanlı ve emniyet açısından kritik sistemler ●

C, C++, Ada, MISRA yönergelerine uygun C (MISRA kodlama kuralları tanımlar), Rust (sertifikalı seçenekler artıyor, ör. Ferrocene), mimariye özgü Assembly, Forth ◐, Erlang/Elixir (hataya dayanıklı sistemler), TinyML ile ilişkili C, MicroPython ◐, CircuitPython ◐, Arduino C++, Espruino JS ◐, Simulink/Stateflow ●, SCADE ◐, Lustre ◐ (eşzamanlı veri akışı), Esterel ○, birlikte donanım ve yazılım tasarımı için VHDL/Verilog, IEC 61131-3 ailesi (aşağıda).

### 5.15 Donanım tanımlama ve doğrulama ◐

Verilog, SystemVerilog, VHDL, Verilog-AMS/SystemC ◐, Chisel ◐ (Scala tabanlı), Amaranth ◐ ve Migen ◐ (Python tabanlı), SpinalHDL ◐, Bluespec ◐, MyHDL ◐, OpenCL-HLS C++, PSL/SVA önerme dilleri ◐, TLA+ ◐ (biçimsel tanımlama), Alloy ◐, Coq/Rocq, Isabelle, Lean, Agda, Idris, ACL2 ◐, Dafny ◐, F* ◐, Why3 ◐, SPARK ◐ (ispat için Ada alt kümesi), VDM ○, Z gösterimi ○, B-Method ◐, Event-B ◐, Promela ◐ (SPIN model denetleyicisi), Maude ◐.

### 5.16 Endüstriyel otomasyon ve PLC ◐

IEC 61131-3 kapsamında geleneksel olarak **Ladder Diagram (Ladder Logic)**, **Structured Text**, **Function Block Diagram**, **Sequential Function Chart** ve **Instruction List** öğretilir. Sonuncusu eski sürümlere aittir. Kullandığınız standart baskısını ve üreticinin desteğini kontrol edin. Üretici lehçeleri ve araçları arasında Siemens SCL/AWL, Rockwell RSLogix, Beckhoff TwinCAT, CODESYS, üreticiye özgü SCADA betikleri ve GRAFCET ◐ var. Robot ve tezgâh programlamada RAPID ◐ (ABB), KRL ◐ (KUKA), Karel ◐ (FANUC), URScript ◐ (Universal Robots), VAL3 ◐ ve G-code ● (CNC/talaşlı imalat) kullanılır.

### 5.17 Veritabanları, depolama ve sorgu motorları ◐

SQL (tüm lehçeler), PL/SQL, Transact-SQL, PL/pgSQL, motora özgü saklı yordam dilleri, Redis Lua betikleri, MongoDB toplulaştırma dili + JavaScript, Cassandra CQL, HBase filtreleri, Riak ○, Neo4j Cypher, SPARQL, InfluxQL ◐ ve Flux ◐ (zaman serileri), PromQL ◐ (izleme sorguları), KQL, Elasticsearch Query DSL, Solr, SQLite SQL, DuckDB SQL, KDB+/Q, GraphQL, OData sorgu dili ◐.

### 5.18 Kabuklar, betikler ve sistem yönetimi ●

Bash, Zsh, Fish ◐, Ksh, Dash, Bourne shell, C shell, tcsh, PowerShell, Windows Batch, cmd, Nushell ✦, Elvish ◐, Oil/Oilshell ◐, Xonsh ◐, rc/Plan 9 shell ○, AWK, sed, Perl, Python, Ruby, Tcl (Expect ◐ ile), REXX ○, NetRexx ○, JCL ● (ana bilgisayar iş denetimi), AppleScript, AutoHotkey ◐, AutoIt ◐, VBScript ○, KiXtart ○, CFEngine/Ansible benzeri yapılandırma dilleri (bkz. §5.21).

### 5.19 Metin işleme, belgeler ve işaretleme benzeri diller ◐

Perl, AWK, sed, XSLT, XQuery, XPath, jq, düzenli ifadeler (bir dil ailesi), TeX/LaTeX ●, METAFONT ◐, PostScript ● (aynı zamanda programlama dili), PDF çizim dilleri, troff/groff ◐, AsciiDoc, Markdown ●, reStructuredText, SGML ○, XML Schema/DTD ◐, XSL-FO, BibTeX ◐.

### 5.20 Grafikler, gölgelendiriciler ve oyun betikleri ◐

GLSL, HLSL, Metal Shading Language, WGSL, Cg ○, RenderMan Shading Language ◐, Open Shading Language (OSL), grafik için CUDA, GML (GameMaker), GDScript ◐ (Godot), Lua (Roblox Luau ◐), Unreal Blueprints ◐ (görsel), Unity C# + ShaderLab/görsel Bolt, Verse ✦ (Epic, UEFN için), ActionScript ○ (eski Flash uygulamaları), Haxe, Unity'de C#, Blueprint benzeri düğüm grafikleri, Blender Python API'si, Maya'da MEL ◐ ve Python, VEX ◐ (Houdini), Processing ◐, p5.js ●, openFrameworks C++, Shadertoy GLSL.

### 5.21 Yapılandırma, altyapı ve politika dilleri ◐

HCL ● (Terraform), YAML (sınıflandırması tartışmalı), JSON (yalnızca veri biçimi sayılabilir), Dhall ◐, CUE ◐, Jsonnet ◐, Pulumi TypeScript/Python/Go/YAML, Ansible YAML görev dosyaları, Chef Ruby DSL, Puppet DSL, Salt SLS, Nix ● (derlemeler için işlevsel bir dil), Dockerfile ◐, Make ● (başlı başına bir dil), CMake ◐, Gradle Groovy/Kotlin DSL, Bazel Starlark ◐, Bicep ◐ (Azure), CloudFormation YAML/JSON, Kubernetes CEL ◐, Rego ◐ (OPA politikaları), Sentry/Atlassian tarzı yapılandırma, Protocol Buffers IDL ◐, Thrift IDL ◐, GraphQL SDL, OpenAPI (belirtim), SQL şema geçişleri, Winglang ✦, Pkl ✦ (Apple'ın yapılandırma dili).

### 5.22 İş uygulamaları, ERP, ana bilgisayarlar ve eski kurumsal sistemler ○

COBOL (IBM Enterprise COBOL 6.5 için 2026'da PTF güncellemeleri sürüyor, açık kaynaklı GnuCOBOL gelişiyor), PL/I, RPG (IBM i), CL (OS/400 denetim dili), ABAP, X++ (Dynamics 365), AL (Business Central), PeopleSoft PeopleCode ◐, Oracle Forms PL/SQL ○, Natural ◐ (Software AG), ADSO ○, Mantis ○, Magic ○, Progress ABL / OpenEdge ◐, PowerBuilder PowerScript ◐, Visual FoxPro ○, xBase/Clipper ○, VB6 ○, ColdFusion CFML ○, NetCOBOL, Micro Focus COBOL/Borland ○ (şimdi OpenText), EGL ○, genel olarak dördüncü kuşak diller, SQL*Plus, Report Program Generator, REXX, JCL, MUMPS/M ◐ (sağlıkta Epic ve VistA), Cache ObjectScript ◐, DIBOL ○, TAL ○ (Tandem NonStop), savunma projelerinde Ada.

### 5.23 Akıllı sözleşmeler ve blokzincir ◐

Solidity, Vyper ✦, Yul ✦ (EVM IR), Huff ✦, Cairo ◐ (StarkNet), Rust (Solana, Polkadot), Move ◐ (Aptos/Sui), Michelson ◐ (Tezos), Plutus ◐ (Cardano, Haskell tabanlı), Aiken ✦ (Cardano), Clarity ◐ (Stacks), Scilla ○ (Zilliqa), Simplicity ✦, Cadence ◐ (Flow), Motoko ◐ (Internet Computer), Solana Sealevel programları, Bitcoin Script ◐, Miniscript ◐, Tact ✦ (TON), FunC ◐ (TON).

### 5.24 Simülasyon, modelleme ve alana özgü diller ◐

Modelica, Simulink/Stateflow, Vensim/Stella sistem dinamiği ◐, GPSS ○, Arena SIMAN ○, Java tabanlı AnyLogic ◐, OpenModelica, MATLAB/Simulink, Ptolemy II ◐, FMU/FMI (arayüz standardı), Ansys APDL ◐, Abaqus Python betikleri, OpenFOAM C++ DSL, GAMS ◐ (eniyileme modellemesi), AMPL ◐, MiniZinc ◐, JuMP ◐ (Julia), Pyomo ◐, CVXPY ◐, CPLEX OPL ◐, PuLP, Lindo ◐, Arena, Witness ○, Plant Simulation ○ (Siemens), FlexSim ◐.

### 5.25 Eğitim ve görsel diller ●

Scratch (dünya sıralamasında 15.), Blockly ◐, Snap! ◐, Alice ◐, App Inventor ◐, NetLogo ◐, Logo (ve Turtle lehçeleri), Processing, p5.js, Racket (öğretim dili olarak), Python (öğretim dili olarak), BBC micro:bit MakeCode ◐, Arduino Blocks, Twine ◐, Ren'Py ◐, Inform 7 ◐ (doğal dile yakın etkileşimli kurgu yazımı), yeni başlayanlar için Godot GDScript, Small Basic ○, Pascal (birçok müfredatta hâlâ öğretim dili), PascalABC.NET ◐, Flowgorithm ◐, Raptor ◐, Kodu ○, Stagecast ○, Squeak/Smalltalk ◐, Etoys ○.

### 5.26 Nesne yönelimli dillerin kökenleri ◐

Smalltalk (Pharo ◐, Squeak ◐, GNU Smalltalk ◐, VisualWorks ◐), Simula ○ (ilk örnek), Objective-C, C++, Java, C#, Eiffel ◐ (sözleşmeye dayalı tasarım, bakımı sürüyor), Beta ○, CLOS ◐, Self ○, Newspeak ○, Ruby, Python, Dart, Scala, Kotlin.

### 5.27 Ezoterik diller ◐

Her dil için çalışır bir uygulama bulamayabilirsiniz. Dil tasarımı deneyleri ve bulmacalar için yararlı olabilecek bu projeleri kurmadan önce tek tek inceleyin.

Brainfuck, Befunge, INTERCAL, LOLCODE, Whitespace, Malbolge, Shakespeare, Piet, Chef, Unlambda, FALSE, Befunge-93/98, GolfScript, CJam, Jelly, 05AB1E, Hexagony, Ook!, Cow, Thue, ///, Semicolon, Deadfish, JSFuck, Rockstar, Velato, Taxi, ZOMBIE, Whenever, ArnoldC, Chicken, Emojicode, Trumpscript, Legit, ChucK ile ilişkili sıra dışı örnekler.

### 5.28 İncelemeye değer tarihsel diller ○

FORTRAN (özgün sürüm, öykünme yoluyla), ALGOL 58/60/68, Lisp 1.5, COBOL-60, BASIC (çok sayıda lehçe), Dartmouth BASIC, PL/I, APL\360, SNOBOL, Icon ◐, SETL ○, PL/M ○, Pascal, Turbo Pascal ○, Modula ○, Mesa ○, Euclid ○, CLU ○, Alphard ○, Gypsy ○, Concurrent Pascal ○, Occam ○ (transputer), Ada 83, CPL ○, B ○, BCPL ○, JOSS ○, IPL ○, FLOW-MATIC ○, Autocode ○, MAD ○, JOVIAL ○ (bazı uçuş elektroniği sistemlerinde hâlâ kullanılıyor), Coral ○, CMS-2 ○, TACPOL ○, SPL ○, RTL/2 ○, Forth (aygıt yazılımlarında kullanımı sürüyor), PostScript, MUMPS, Snobol4.

### 5.29 Yeni ve yükselen diller (2015–2026) ✦

Rust, TypeScript, Kotlin, Swift, Go, Zig, Mojo, Gleam, Roc, Odin, V (Vlang), Hare, Carbon, Vale, Hylo, Austral, Crystal, Nim, Pony, Jai, Beef, Unison, Grain, Inko, Virgil, C3, Ante, Koka, Effekt, Verse, Flix, Koto, Luau, Winglang, Pkl, Aiken, Tact, Vyper, Bosque, Slint UI DSL, HVM/Bend ✦ (paralel işlevsel programlama), Lean 4, Wren ◐, Janet ◐, Fennel ◐, Carp ◐.

### 5.30 Dizi, vektör ve APL ailesi ◐

APL (Dyalog, GNU APL), J, K, Q, BQN ✦, Ivy ◐, NumPy (kütüphane), MATLAB (matris odaklı), R (vektörleştirilmiş), Fortran (yerleşik dizi işlevleri), Chapel, Julia, Wolfram Language.

### 5.31 Eşzamanlılık odaklı diller ◐

Erlang, Elixir, Gleam, Go (goroutines), Rust (eşzamansızlık ve sahiplik), Pony (aktörler ve yetenekler), Akka/Scala, Clojure (STM), Occam ○, Ada (görevler), Chapel, X10 ○, Orc ○, JoCaml ○, Concurrent ML ◐, Java sanal iş parçacıkları, Kotlin eş yordamları, Swift eşzamanlılığı, Crystal (hafif iş parçacıkları).

### 5.32 İspat yardımcıları ve biçimsel diller ◐

Coq/Rocq, Lean 4, Isabelle/HOL, Agda, Idris, F*, Dafny, ACL2, Mizar ○, HOL Light ◐, HOL4 ◐, Matita ○, NuPRL ○, PVS ◐, TLA+, Alloy, Event-B, B-Method, SPARK, Why3, Maude, Athena ○, Twelf ◐, Beluga ◐, Cedille ○, Andromeda ○, Arend ◐, Cubical Agda.

---

## 6. Bir dilin hâlâ kullanılabiliyor olması pratikte ne anlama gelir?

Aşağıdaki beş durum, bir dilin kullanımda kalmasını sağlayan etkenleri ve o dile bağımlı olmanın risklerini gösterir.

| Destek biçimi | Örnekler | Riskler |
| --- | --- | --- |
| **Standart kuruluşu ve birden çok üretici** | Fortran (ISO/IEC 1539, bir düzineden fazla derleyici), Ada (ISO, GNAT ve AdaCore), C/C++ (ISO, GCC/Clang/MSVC), COBOL (ISO, IBM, GnuCOBOL ve Micro Focus) | Birden çok uygulama bağımlılık riskini azaltabilir. Platformu ve üretici desteğini ayrıca inceleyin. |
| **Tek üreticinin platform desteği** | Swift (Apple), C# (.NET, Microsoft), Kotlin (JetBrains/Google), ABAP (SAP), X++ (Microsoft), Apex (Salesforce) | Destek, üreticiye ve platformun ömrüne bağlıdır. Geçiş ve lisans riskleri sürer. |
| **Kurumsal destekli açık kaynak topluluğu** | Rust (Foundation), Go (Google), TypeScript (Microsoft), Python (PSF), Elixir (topluluk ve Dashbit), Zig (ZSF) | Düşük ila orta risk. Projenin nasıl yönetildiği önemlidir. |
| **Kurumsal sahibi olmayan küçük topluluk** | Crystal, Nim, D, Hare, Hylo, Vale, Odin | Orta risk. Proje etkin olsa da sorunları kendi başınıza çözmeniz gerekebilir. |
| **Gelişimi durmuş, kritik sistemlerde çalışan diller** | VB6, Classic Visual Basic, Visual FoxPro, PL/I, RPG, MUMPS, Turbo Pascal dönemi kodu | Kullanım sürse de yaygınlık artmıyor. Gelecekteki işler bakımla sınırlı. |

Bir dilin *bugün* kullanılabildiğine işaret eden göstergeler

- Değişiklik günlüğü, desteklenen platformlar ve bakım politikası açıklanmış yakın tarihli bir sürüm.
- Etkin paket depolarına erişen bir paket yöneticisi (PyPI, npm, crates.io, Hackage, Hex, Maven Central, NuGet, Packagist, LuaRocks).
- Son üç yılda yayımlanmış kitaplar ve yakın zamanda kullanılan Stack Overflow etiketleri.
- En az iki düzenleyicide veya geliştirme ortamında dil sunucusu desteği.
- Sürekli entegrasyon sistemlerinde ve konteyner imajlarında yer alması.

Dilin yalnızca *kâğıt üzerinde* kullanılabildiğine işaret eden durumlar

- Beş yıldan uzun süredir sürüm yok ve bakım gören bir çatal proje bulunmuyor.
- Kurulum için 1990'lardan kalma bir araç zincirini derlemek gerekiyor.
- Paket ekosistemi, dil sunucusu ve belge güncellemeleri yok.
- Artık dağıtılmayan bir işletim sistemi gerekiyor.

---

## 7. 2026'da dikkat çeken değişimler

- **Rust, Eylül 2026 TIOBE tablosunda 10. sırada.** Bu veri tek başına ilk ona ne zaman girdiğini göstermez.
- **MATLAB on yılı aşkın süredir ilk kez ilk 20'nin dışına çıktı** ve yaklaşık 27. sıraya geriledi. Python, R ve Julia aynı kullanım alanlarında yaygınlaştı.
- **Julia** 21. sıraya yükselerek yeniden ilk 20'ye yaklaştı.
- **Ada ve Objective-C ilk 20'ye döndü.** Perl ve Ruby bu gruptan çıktı.
- **Python'ın TIOBE puanı %18'in altına indi.** Bu tabloda hâlâ birinci. Stack Overflow anketinde ise kullanımında 7 puanlık artış görüldü.
- **TypeScript, GitHub Octoverse 2025'te birinci oldu.** Yapay zekâ destekli geliştirme ve tipli dillerin yaygınlaşması bunda önemli rol oynadı.
- [Mojo'nun resmî belgeleri ve duyurularına](https://mojolang.org/docs/) göre **Mojo 1.0 çıktı ve kaynak kodu açıldı** (Ağustos 2026). Bu kilometre taşı, başka dillerde benzeri olmadığı anlamına gelmez.
- **Gleam**, Stack Overflow anketine ilk kez katıldığı yıl en beğenilen ikinci dil oldu (%70).

---

## 8. Daha ayrıntılı araştırma için kaynaklar

Daha geniş listelere ulaşmak için şu kaynaklardan yararlanabilirsiniz.

| Kaynak | İçerik | Bağlantı |
| --- | --- | --- |
| Historical Encyclopedia of Programming Languages (HOPL) | Tarihleri ve soy ağaçlarıyla yaklaşık 8.945 tarihsel ve güncel dil | https://hopl.info/ |
| Wikipedia, *List of programming languages* | İşaretleme ve ezoterik diller hariç yaklaşık 700 tanınmış dilin alfabetik listesi | https://en.wikipedia.org/wiki/List_of_programming_languages |
| TIOBE Index | Her ay güncellenen ilk 50 sıralaması ve 51–100 arasındaki diller | https://www.tiobe.com/tiobe-index/ |
| GitHub Octoverse | Depo etkinliğine göre hangi dillerde kod yazıldığı | https://octoverse.github.com/ |
| Stack Overflow Developer Survey | Geliştiricilerin kullandığı, beğendiği ve kullanmak istediği teknolojiler | https://survey.stackoverflow.co/2025/technology |
| IEEE Spectrum Top Programming Languages | Aramalar, soru ve yanıtlar, GitHub ve makalelerden derlenen sıralama | https://spectrum.ieee.org/top-programming-languages-2025 |
| Esolang wiki | Çoğunun çalışan yorumlayıcısı olan binlerce ezoterik dil | https://esolangs.org/ |
| Rosetta Code | Aynı görevlerin 900'den fazla dilde çözümleri ve pratik kullanım örnekleri | https://rosettacode.org/ |
| Programming Language Database / PLDB | Binlerce dil hakkında yapılandırılmış veri | https://pldb.io/ |

---

## 9. Kısa yanıt

“Bugün hangi dillerde yazılım geliştirip çalıştırabilirim?” sorusuna yaklaşık sayılarla yanıt verelim.

- **~20** dilde yaygın kariyer olanakları var. Bunlar arasında Python, JavaScript, TypeScript, Java, C#, C, C++, Go, Rust, SQL, Swift, Kotlin, PHP, Ruby, R, Scala, Dart, Fortran ve COBOL bulunuyor.
- **~100** dilin destek gördüğü, doğru iş için tercih edilebileceği uzmanlık alanları var.
- **~700** dil, varlığını bilmeye değecek ölçüde iz bırakmış durumda.
- **~8.945** dil belgelenmiş. Bunların bir bölümü yalnızca tarihsel, akademik veya eğlence amaçlı ilgi görüyor.

Katalogdaki dillerin tamamı için kurulum testi yapılmadı. Seçtiğiniz dilin uygulamasını, işletim sistemi desteğini, lisansını ve bakım durumunu doğrulayın. Bu depodaki çalıştırma kanıtları POL için yapılandırılan kod örneği kontrolleriyle sınırlıdır.

### Kaynaklar

- [TIOBE Index, Eylül 2026](https://www.tiobe.com/tiobe-index/)
- [Eylül 2026 TIOBE dizininin TechRepublic özeti](https://www.techrepublic.com/article/news-tiobe-index-language-rankings)
- [GitHub Octoverse 2025](https://octoverse.github.com/) ve [GitHub blog duyurusu](https://github.blog/news-insights/octoverse/octoverse-a-new-developer-joins-github-every-second-as-ai-leads-typescript-to-1)
- [Stack Overflow Developer Survey 2025 — Technology](https://survey.stackoverflow.co/2025/technology)
- [IEEE Spectrum Top Programming Languages 2025](https://spectrum.ieee.org/top-programming-languages-2025) ve [yöntemi](https://spectrum.ieee.org/top-programming-languages-methodology-2025)
- [Fortran-lang: dilin durumu ve derleyiciler](https://fortran-lang.org/compilers)
- [Fortran derleyici güncellemeleri, 2026](https://degenerateconic.com/fortran-compiler-updates-2026.html)
- [IBM Enterprise COBOL for z/OS düzeltme listesi ve yeni özellikler](https://www.ibm.com/support/pages/fix-list-and-new-features-enterprise-cobol-zos)
- [GnuCOBOL / SuperBOL](https://superbol.eu/en/solutions/gnucobol)
- [IEEE Spectrum: Long-Enduring COBOL May Still Have a Shelf Life](https://spectrum.ieee.org/cobol-programming-shelf-life)
- [Mojo'nun resmî belgeleri, sürüm duyuruları ve kararlılık politikası](https://mojolang.org/docs/)
- [Uzmanlık alanlarında kullanılan çağdaş programlama dilleri, 2026 incelemesi](https://www.youngju.dev/blog/culture/2026-05-16-niche-modern-languages-2026-crystal-pony-mojo-carbon-hare-roc-vale-virgil-deep-dive.en)
- [Kaç programlama dili var? (HOPL sayımı)](https://www.testgorilla.com/blog/how-many-programming-languages/)
- [Wikimedia: List of programming languages](https://en.wikipedia.org/wiki/List_of_programming_languages)

---

*17 Eylül 2026'da derlendi. Sayılar ve sıralamalar aydan aya değişir. İlk 20 ile kullanılabilirlik ölçütlerinin daha az değişmesi beklenir.*
