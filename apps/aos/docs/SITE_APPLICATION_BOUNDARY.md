# Site ve ayrı AOS uygulaması / Site and separate AOS application

## Türkçe

Ana depodaki `apps/aos` dizini kamuya açık ürün tanıtımı ve teknik anlatım yüzeyidir. Statik sayfalar, etkileşimli mimari çizimler, deterministik örnekler, mimari kararlar ve tarihli kanıt kayıtlarını içerir.

Gerçek model servisleri, görev yürütme, Computer Gateway, Agent Computer, kalıcı durum, araçlar, sonuç doğrulaması ve eğitim ayrı uygulama reposunda geliştirilecektir. Bu reponun adı ve adresi sağlanmadı. Ayrı bir runtime reposu oluşturulmadı veya yeniden adlandırılmadı. Merkezi `site.repository` alanı doğrulanmamış durumda tutulur.

Tarayıcıdaki akış gerçek dosya oluşturmaz, model çalıştırmaz, bilgisayar kontrol etmez veya eğitim yapmaz. Onay/ret/kontrol devri düğmeleri yalnız açıklama durumunu değiştirir. GitHub/Azure yayını ve IHS alan adı yalnız bu statik web sitesini yayımlar.

“Agent Operating System” ajan görevlerini düzenleyen bir ortamı anlatır; yeni çekirdek veya Linux dağıtımı iddiası değildir. Açık kaynak tasarım hedefidir; lisans ve erişilebilir kaynak repo doğrulanmadı.

19 Eylül 2026 mimari paketinden yararlanıldı. Kaynak dosyalar değiştirilmedi; uygulama kickoff’u yürütülmedi. Tasarım ve paket kontrolleri gerçek runtime başarısı olarak sunulmadı.

## English

The `apps/aos` directory in the shared repository is the public product and technical explanation surface. It contains static pages, interactive architecture diagrams, deterministic examples, design decisions and dated evidence records.

Actual model services, task execution, Computer Gateway, Agent Computer, persistent state, tools, outcome verification and training belong to a separate application repository. Its name and URL have not been supplied. No separate runtime repository was created or renamed. The central `site.repository` setting remains unverified.

Browser walkthroughs do not create real files, run models, control computers or train anything. Approval, rejection and takeover controls only change the explanation state. GitHub/Azure publication and the IHS domain publish only this static website.

“Agent Operating System” means an environment coordinating agent tasks, not a new kernel or Linux distribution. Open source is a design goal; no license or accessible source repository has been verified.

The 19 September 2026 architecture package informed the site. Source files were not modified and its application kickoff was not executed. Design and package validation are not presented as runtime success.
