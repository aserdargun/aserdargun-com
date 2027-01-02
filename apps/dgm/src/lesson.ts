import {
  Archive,
  ArrowUp,
  Bot,
  ChartColumn,
  CodeXml,
  Compass,
  Files,
  FlaskConical,
  GitBranch,
  History,
  MapPinned,
  Route,
  Trophy,
} from 'lucide-react'
import type { Lesson, T } from '@aserdargun/lab-ui'

export function lesson(t: T): Lesson {
  const method = t('Yöntem', 'Method')
  const theory = t('Kuram', 'Theory')
  const evaluation = t('Ölçüm', 'Evaluation')
  const exploration = t('Keşif', 'Exploration')
  return {
    name: 'Darwin Gödel Machine',
    headline: [t('Hangi sürüm', 'Which version'), t('kalsın?', 'stays?')],
    alt: t(
      'Ahşap bir labirentte turuncu bir robot, pusulalı yeşil bir robot ve hedefi gösteren bayrak.',
      'An orange rover and a green rover with a compass in a wooden maze with a flag marking the goal.',
    ),
    questions: [
      {
        lead: t(
          'Yeşil robot altı labirentin dördünü çözüyor. Turuncu robot ikisini çözüyor ama geçtiği yolu kaydediyor. İkisini de saklayacak yerin var.',
          'The green rover solves four of six mazes. The orange one solves two but records its route. You have room for both.',
        ),
        prompt: t('Yarın için hangisini saklarsın?', 'Which would you keep for tomorrow?'),
        options: [t('Yeşili', 'Green'), t('İkisini de', 'Both'), t('Turuncuyu', 'Orange')],
        icons: [Compass, Archive, Route],
        correct: 1,
        why: t(
          'Yeşil bugün önde. Turuncunun yol kaydına geri dönüş ekleyince daha önce çıkamadığı bir çıkmazdan kurtulabilir. İki sürümü saklarsan bu fikri sınayabilirsin.',
          'Green leads today. With a way to retrace its recorded route, orange could escape a dead end. Keeping both lets you test that idea.',
        ),
      },
      {
        lead: t(
          'Robot çıkmaza kadar her dönemece bir işaret bıraktı. Şimdi önünde duvar var ve aynı yolu tekrar denememesi gerekiyor.',
          'The rover marked every turn on the way into a dead end. Now it faces a wall and needs to avoid repeating its mistake.',
        ),
        prompt: t('Yol kaydını nasıl kullanır?', 'How can it use the trail?'),
        options: [t('Hızlanır', 'Speed up'), t('Başa döner', 'Restart'), t('Geri izler', 'Retrace')],
        icons: [ArrowUp, History, Route],
        correct: 2,
        why: t(
          'Son ayrım noktasına döner ve denenmemiş yolu seçer. Kayıt tutmak ile kaydı bir kararda kullanmak iki ayrı beceri.',
          'It returns to the last fork and tries an unexplored path. Recording a route and using that record to decide are two different skills.',
        ),
      },
      {
        lead: t(
          'Yeni sürüm altı labirentin hepsini çözdü. Yarın duvarların yerini değiştirirsen yine çıkışı bulacak mı?',
          'The new version solved all six mazes. Will it still find the exit when you change the walls tomorrow?',
        ),
        prompt: t('Hangi kanıta ihtiyacın var?', 'What evidence do you need?'),
        options: [
          t('Yeni görevler', 'New tasks'),
          t('Sürüm sayısı', 'Version count'),
          t('En iyi puan', 'Best score'),
        ],
        icons: [MapPinned, Files, Trophy],
        correct: 0,
        why: t(
          'Aynı altı labirentte iyi sonuç almak, yeni bir düzende başarıyı garanti etmez. Kuralları sabitle ve daha önce görmediğin görevlerle ölç.',
          'Success on the same six mazes cannot guarantee success on new layouts. Freeze the rules and test on tasks you have never used.',
        ),
      },
    ],
    intro: [
      t(
        'Bir kodlama ajanı, bir yazılımdaki hatayı bulup düzeltebilen programdır. DGM’de ajan kendi kodunu da değiştirir. Sistem yeni sürümü görevlerde sınar. Çalışan ve kod düzenleyebilen sürümleri saklar. Böylece eski bir fikri yeniden deneyebilir.',
        'A coding agent is a program that works on software tasks. In DGM, it edits its own code too. The system tests new versions on tasks and keeps those that run and can still edit code. An earlier idea can become a new branch.',
      ),
      t(
        'Darwin adı, farklı sürümlerin türeyip seçilmesini anlatır. Gödel makinesi bir değişikliğin yararını önceden kanıtlamayı amaçlar. DGM ise değişikliği uygular, sonucunu görevlerde ölçer ve yeniden seçilebilecek sürümleri saklar.',
        'Darwin points to variation and selection. A Gödel machine seeks a proof of benefit before a rewrite. DGM implements a change, measures it on tasks and retains versions that can be selected again.',
      ),
      t(
        'Araştırmada temel modelin ağırlıkları sabit kalır. Değişen, kodlama ajanının kendi kaynak kodu ve araçlarıdır. Ajanın düzenleme becerisi, bir sonraki sürümü nasıl yazacağını da etkiler. Arşivi yöneten seçim kuralı deney boyunca sabittir.',
        'The study holds foundation model weights fixed. The coding agent changes its source code and tools. Editing ability can also affect how it implements its next revision. The outer archive selection rule stays fixed throughout the experiment.',
      ),
    ],
    steps: [
      {
        name: t('Seç', 'Select'),
        title: t('Hangi sürümden başlayalım?', 'Where should the next branch start?'),
        icon: GitBranch,
        copy: [
          t(
            'En son yaptığın robotu geliştirmek zorunda değilsin. Sakladığın herhangi bir sürümün kopyasıyla başlayabilirsin. Bu kopyanın geldiği sürüme ebeveyn denir.',
            'You can start with a copy of an older rover. The version you copy is called the parent. Keeping it lets you try another change later.',
          ),
          t(
            'DGM başarılı sürümleri daha sık seçer. Puanlar eşitse daha az çalışan alt sürümü olanın şansı daha yüksektir. Bu sayede az denenmiş bir fikre de sıra gelebilir.',
            'DGM samples stronger versions more often. When two scores match, the one with fewer working children gets a greater chance. This gives less explored ideas a turn.',
          ),
          t(
            'Makalenin C.2 ekinde tam puan almayan sürümler seçime girer. Başarı oranı bir sigmoid eğrisinden geçirilir. Sonuç, çalışan alt sürüm sayısının bir fazlasına bölünür. Ağırlıklar toplamı 1 olacak şekilde ölçeklenir.',
            'Appendix C.2 considers versions with less than perfect scores. A sigmoid maps the success rate to a value that is divided by one plus the number of functioning children. Normalizing the weights gives the sampling probabilities.',
          ),
        ],
        example: t(
          'B dört labirenti çözüyor. C yalnız ikisini çözüyor ama iz tutabiliyor. B ile çalışırken bile C arşivde kalıyor.',
          'B solves four mazes. C solves just two but can record a trail. Even while you work on B, C remains available.',
        ),
      },
      {
        name: t('Değiştir', 'Edit'),
        title: t('Ajan kendi aracını değiştirir', 'The agent revises its own tool'),
        icon: CodeXml,
        copy: [
          t(
            'Bir metni düzeltirken her seferinde tüm sayfayı yeniden yazdığını düşün. Yalnız hatalı satırı değiştiren bir araç yapsan sonraki düzeltmeler de kolaylaşır. DGM’de bir ajan böyle bir aracı kendi programına ekleyebilir.',
            'Imagine rewriting a whole page for every typo. A tool that edits just one line could help with later corrections too. A DGM agent can add such a tool to its own program.',
          ),
          t(
            'Bir model önceki görevlerin kayıtlarını inceler ve bir değişiklik önerir. Seçilen ajan bu öneriyi kendi kodunun bir kopyasında uygular. Böylece görevleri çözen araçlar, ajanın kendini düzenlerken kullandığı araçlarla birlikte gelişebilir.',
            'A model inspects earlier task logs and proposes a change. The selected agent implements that suggestion in a copy of its own code. The tools used for tasks can also improve the way the agent edits itself.',
          ),
          t(
            'Çalışmada tanı koyan model ayrı bir öneri üretir. Ebeveyn ajan öneriyi bir yazılım görevi olarak alır. Değişiklik, dosya görüntüleme ve düzenleme gibi işlemleri veya birden fazla çözümü değerlendiren iş akışını etkileyebilir.',
            'In the study a separate model diagnoses an opportunity. The parent receives the proposal as a software task. It may change file viewing and editing operations or introduce a workflow for reviewing multiple solutions.',
          ),
        ],
        example: t(
          'C yolu kaydediyor, ama bir çıkmazda duruyor. Kopyasına, izleri geriye doğru takip ederek kavşağa dönme kuralı ekle.',
          'C records a path but stalls at a dead end. Add a rule to its copy that retraces the path to the fork.',
        ),
      },
      {
        name: t('Sına', 'Test'),
        title: t('Ne değiştiğini ölç', 'Measure the difference'),
        icon: FlaskConical,
        copy: [
          t(
            'Önce iki sürüme de aynı görevleri ver. Her birinin nerede durduğuna bak. Toplam puan aynı kalsa bile farklı sorunları çözmüş olabilirler.',
            'Give both versions the same tasks. Look at where each one stops. They might solve different problems even with identical scores.',
          ),
          t(
            'Makalede adaylar yazılım görevlerinde sınanır. Kodun çalışması ve ajanın dosya düzenleyebilmesi ayrıca kontrol edilir. Bir görevi çözmek, kendi programını yeniden düzenleyebileceğini tek başına göstermez.',
            'The paper evaluates candidates on coding tasks. It also checks whether the code runs and the agent retains its editing ability. Solving a task alone does not establish that it can edit itself again.',
          ),
          t(
            'Çalışma maliyeti sınırlamak için aşamalı değerlendirme kullanır. Bazı adaylar daha çok görevde sınanır. Başarı oranlarını karşılaştırırken görev sayısını, örnek seçimini ve deneme hakkını da incele. Tam Polyglot sonucu ile 50 soruluk ara ölçüm farklıdır.',
            'The study uses staged evaluation to contain cost. Some candidates face more tasks. Compare task counts, subset selection and attempts when reading rates. The full Polyglot result and the 50-task intermediate estimate differ.',
          ),
        ],
        example: t(
          'B ve D aynı dört labirenti çözer. D ayrıca iz tutar. Puanın aynı kalması, yeni bir yeteneğin eklenmediğini göstermez.',
          'B and D solve the same four mazes. D also records a trail. A flat score can hide a new capability.',
        ),
      },
      {
        name: t('Sakla', 'Archive'),
        title: t('Eski bir dala geri dön', 'Return to an earlier branch'),
        icon: Archive,
        copy: [
          t(
            'Bir sürümün arşivde kalması, onu hemen kullanman gerektiği anlamına gelmez. O sürümü daha sonra başka bir fikri denemek için saklarsın.',
            'Keeping a version in the archive does not require using it now. It means you can come back and try a different idea.',
          ),
          t(
            'Çalışan ve düzenleme yeteneğini koruyan bir sürüm, puanı ebeveyninden düşük olsa da arşive girebilir. Sonraki değişiklik, tam da o sürümün getirdiği özelliğe ihtiyaç duyabilir.',
            'An agent that runs and retains editing ability can enter the archive even if it scores below its parent. A later change may need exactly the capability it introduced.',
          ),
          t(
            'Makalede en iyi SWE-bench ajanına giden soyda puan iki kez düşer. Bu, tek başına en yüksek puanın bazı yolları gizleyebildiğini gösterir. Bir sürümü arşive almanın ve gerçek bir ortamda kullanıma açmanın ölçütleri ayrıdır. Araştırmacılar yalıtılmış ortamlar ve insan gözetimi kullandı.',
            'The lineage of the best SWE-bench agent in the paper has two score dips. Tracking only the top score can obscure these paths. Archiving and releasing an agent require different decisions. The researchers used isolated environments and human oversight.',
          ),
        ],
        example: t(
          'B’yi koru. C’den geri dönüşü bilen E’yi türet. Sonra E’ye pusula ekleyip hangi labirenti ilk kez çözdüğüne bak.',
          'Keep B. Use C to build E, which can backtrack. Then add a compass to E and see which maze it solves for the first time.',
        ),
      },
    ],
    quiz: {
      lead: '',
      prompt: t(
        'Puanı düşen bir sürümü saklamak ne zaman işe yarayabilir?',
        'When might keeping a lower-scoring version help?',
      ),
      options: [
        t('En yeniyse', 'It is newest'),
        t('Yeni bir araç getirdiyse', 'It adds a tool'),
        t('Daha büyükse', 'It is larger'),
      ],
      icons: [History, Bot, ChartColumn],
      correct: 1,
      why: t(
        'Yeni araç daha sonraki bir değişikliğin önünü açabilir. Bunu ancak o dalı yeniden sınayarak öğrenirsin.',
        'Another change may build on the new tool. You find out by testing that branch again.',
      ),
    },
    experiments: [
      ['maze', t('Labirent', 'Maze')],
      ['archive', t('Sürüm ağacı', 'Version tree')],
      ['selection', t('Seçim', 'Selection')],
    ],
    papers: [
      {
        year: 2025,
        title: 'Darwin Gödel Machine: Open-Ended Evolution of Self-Improving Agents',
        authors: 'Jenny Zhang, Shengran Hu, Cong Lu, Robert Lange & Jeff Clune',
        link: 'https://arxiv.org/abs/2505.22954',
        focus: method,
        finding: t(
          'Yazarlar 80 tur sonunda SWE-bench Verified’ın 200 görevlik alt kümesinde %20’den %50’ye, tam Polyglot üzerinde %14,2’den %30,7’ye yükseliş bildiriyor. Şekil 3’te en iyi ajanın soyunu, Ek C.2’de seçim hesabını incele.',
          'After 80 iterations the authors report a rise from 20% to 50% on 200 SWE-bench Verified tasks and from 14.2% to 30.7% on the full Polyglot set. See Figure 3 for the lineage and Appendix C.2 for selection.',
        ),
        boundary: t(
          'Bunlar çalışmanın belirli modeller ve görevlerle elde ettiği sonuçlar. Buradaki altı labirent ayrı bir öğretim örneği.',
          'The paper reports these results for specific models and tasks. The six mazes here are a separate teaching exercise.',
        ),
      },
      {
        year: 2003,
        title:
          'Goedel Machines: Self-Referential Universal Problem Solvers Making Provably Optimal Self-Improvements',
        authors: 'Jürgen Schmidhuber',
        link: 'https://arxiv.org/abs/cs/0309048',
        focus: theory,
        finding: t(
          'Bir değişikliğe hemen geçmenin aramayı sürdürmekten daha yararlı olacağını kanıtlamaya dayanan bir tasarım sunar.',
          'Proposes a system that seeks a proof that switching now beats continuing the search for rewrites.',
        ),
        boundary: t(
          'Kanıt, seçilen aksiyomlara ve fayda tanımına bağlıdır. DGM’nin deney puanı böyle bir kanıt sağlamaz.',
          'The proof depends on the axioms and utility definition. A DGM benchmark score provides no such proof.',
        ),
      },
      {
        year: 2015,
        title: 'Illuminating search spaces by mapping elites',
        authors: 'Jean-Baptiste Mouret & Jeff Clune',
        link: 'https://arxiv.org/abs/1504.04909',
        focus: exploration,
        finding: t(
          'MAP-Elites, farklı özelliklere sahip çözümleri ayrı hücrelerde tutar. Böylece aynı hedefe giden çeşitli tasarımlar görülebilir.',
          'MAP-Elites keeps strong solutions in cells defined by their features, revealing different ways to meet the same goal.',
        ),
        boundary: t(
          'Hücreleri tasarımcı tanımlar. DGM’nin sürüm arşivi bu ızgarayı kullanmaz.',
          'Designers define the cells. DGM does not use this grid for its archive.',
        ),
      },
      {
        year: 2019,
        title:
          'Paired Open-Ended Trailblazer (POET): Endlessly Generating Increasingly Complex and Diverse Learning Environments and Their Solutions',
        authors: 'Rui Wang, Joel Lehman, Jeff Clune & Kenneth O. Stanley',
        link: 'https://arxiv.org/abs/1901.01753',
        focus: exploration,
        finding: t(
          'POET, yeni ortamlarla birlikte çözümler de üretir ve bir ortamda öğrenilen davranışı başka bir ortama aktarır.',
          'POET generates environments alongside their solutions and transfers behavior between environments.',
        ),
        boundary: t(
          'Buradaki labirentler tüm sürümler için sabittir. POET’te görevler de değişir.',
          'The mazes here are fixed across versions. In POET the tasks also evolve.',
        ),
      },
      {
        year: 2023,
        title: 'Self-Taught Optimizer (STOP): Recursively Self-Improving Code Generation',
        authors: 'Eric Zelikman, Eliana Lorch, Lester Mackey & Adam Tauman Kalai',
        link: 'https://arxiv.org/abs/2310.02304',
        focus: method,
        finding: t(
          'Bir programı iyileştiren yordamı kendi kodu üzerinde çalıştırarak arama yönteminin de değişebileceğini gösterir.',
          'Applies a program improver to its own code so the search procedure itself can change.',
        ),
        boundary: t(
          'Kazanç, kullanılan görev ve puanlama işlevine bağlıdır. Bu deney dil modelinin ağırlıklarını güncellemez.',
          'Gains depend on the tasks and scoring function. This experiment leaves the language model weights fixed.',
        ),
      },
      {
        year: 2023,
        title: 'SWE-bench: Can Language Models Resolve Real-World GitHub Issues?',
        authors:
          'Carlos E. Jimenez, John Yang, Alexander Wettig, Shunyu Yao, Kexin Pei, Ofir Press & Karthik Narasimhan',
        link: 'https://arxiv.org/abs/2310.06770',
        focus: evaluation,
        finding: t(
          'Gerçek yazılım depolarındaki sorunları görev haline getirir. Önerilen değişikliklerin etkisini testlerle ölçer.',
          'Turns issues from real repositories into tasks and uses tests to measure the effects of proposed changes.',
        ),
        boundary: t(
          'Verilen testlerden geçmek tüm olası girdilerde doğruluğu veya güvenliği kanıtlamaz.',
          'Passing the supplied tests cannot prove correctness or safety for all inputs.',
        ),
      },
    ],
    glossary: [
      [
        t('Ajan', 'Agent'),
        t(
          'Bir görevi tamamlamak için gözlemlere göre eylem seçen program.',
          'A program that uses observations to choose actions for a task.',
        ),
      ],
      [
        t('Arşiv', 'Archive'),
        t(
          'Yeni bir değişiklik için tekrar seçilebilecek sürümlerin koleksiyonu.',
          'Versions that can be chosen again as starting points for changes.',
        ),
      ],
      [
        t('Ebeveyn', 'Parent'),
        t('Yeni sürümün oluşturulduğu kaynak sürüm.', 'The version from which a new version is created.'),
      ],
      [
        t('Soy ağacı', 'Lineage tree'),
        t(
          'Her sürümü türediği ebeveyne bağlayan kayıt. Aynı kökten ayrılan dalları gösterir.',
          'A record connecting each version to its parent and showing where branches diverge.',
        ),
      ],
      [
        t('Ara basamak', 'Stepping stone'),
        t(
          'Şimdiki puanı düşük olsa bile daha sonraki bir çözümü mümkün kılan sürüm.',
          'An earlier version that makes a later solution possible despite a modest score.',
        ),
      ],
      [
        t('Kendini değiştirme', 'Self-modification'),
        t(
          'Ajanın kendi işleyişini belirleyen kod üzerinde değişiklik yapması.',
          'An agent editing the code that governs its own behavior.',
        ),
      ],
      [
        t('Temel model', 'Foundation model'),
        t(
          'Ajanın öneri veya kod üretirken yararlandığı, önceden eğitilmiş model.',
          'The pretrained model an agent uses to produce proposals or code.',
        ),
      ],
      [
        t('Açık uçlu arama', 'Open-ended search'),
        t(
          'Önceden belirlenmiş tek bir tasarımla sınırlı kalmadan yeni dallar deneyen arama. Bir koşunun yine de bütçesi olabilir.',
          'Search that keeps exploring new branches without a single prescribed final design. Each run can still have a budget.',
        ),
      ],
      [
        t('Açgözlü seçim', 'Greedy selection'),
        t(
          'Her turda en yüksek puanlı sürümden başlama kuralı.',
          'A rule that always starts from a highest-scoring version.',
        ),
      ],
      [
        t('Sigmoid', 'Sigmoid'),
        t(
          'Girdiyi S biçimli bir eğriyle 0 ile 1 arasına taşıyan işlev.',
          'An S-shaped function that maps an input to a value between 0 and 1.',
        ),
      ],
      [
        t('Deneysel kanıt', 'Empirical evidence'),
        t(
          'Belirli koşullarda yaptığın ölçümlerden öğrendiklerin. Başka koşullarda sonuç değişebilir.',
          'What you learn by measuring under particular conditions. Results can change under different conditions.',
        ),
      ],
      [
        t('Kıyaslama kümesi', 'Benchmark'),
        t(
          'Sürümleri ortak bir kuralla ölçmek için kullanılan görevler ve değerlendirme yöntemi.',
          'A set of tasks and a scoring procedure for comparing versions.',
        ),
      ],
      [
        t('Geri izleme', 'Backtracking'),
        t(
          'Bir yol tıkanınca önceki karar noktasına dönüp başka bir yol deneme.',
          'Returning to an earlier decision point to try another route after reaching a dead end.',
        ),
      ],
    ],
    related: [
      ['/rsi/?lang=' + t('tr', 'en'), t('RSI · Kendini geliştirme', 'RSI · Self-improvement')],
      ['/hns/' + t('tr', 'en') + '/', t('HNS · Ajan araçları', 'HNS · Agent tools')],
      ['/evl/' + t('tr', 'en') + '/', t('EVL · Değerlendirme', 'EVL · Evaluation')],
    ],
    limit: t(
      'Bu derste altı robot sürümü hazır kurallarla çalışır. Tarayıcıda dil modeli çağrılmaz, kaynak kodu değiştirilmez.',
      'This lesson runs six rover versions with predefined rules. The browser calls no language model and rewrites no source code.',
    ),
  }
}
