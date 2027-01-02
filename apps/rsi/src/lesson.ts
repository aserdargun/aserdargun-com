import {
  Gauge,
  Settings2,
  Repeat2,
  ChartColumn,
  FlaskConical,
  Split,
  Search,
  ArrowUpDown,
  Scale,
  Eye,
  BookOpen,
} from 'lucide-react'
import type { Lesson, T } from '@aserdargun/lab-ui'
export function lesson(t: T): Lesson {
  const method = t('Yöntem', 'Method'),
    evidence = t('Değerlendirme', 'Evaluation'),
    theory = t('Kuram', 'Theory')
  const task = t('Ayırma', 'Sorting'),
    proposal = t('Aday', 'Candidate'),
    cycle = t('Döngü', 'Loop'),
    trial = t('Sınama', 'Test')
  const icons = [Gauge, Settings2, ChartColumn]
  return {
    name: t('Özyinelemeli Kendini Geliştirme', 'Recursive Self-Improvement'),
    headline: [t('Makine nasıl', 'How can it'), t('gelişir?', 'improve?')],
    alt: t(
      'Ahşap düzeneğin eğimli raylarında iki kutuya doğru yuvarlanan farklı boylarda bilyeler.',
      'Different sized marbles roll down the sloping rails of a wooden sorter towards two bins.',
    ),
    questions: [
      {
        lead: t(
          'Büyük bilyeler sağa gitmeli. 15 mm’lik bir bilye yanlış kutuya düştü. Makinenin hangi ayarı bu kararı doğrudan değiştirir?',
          'Large marbles should roll right. A 15 mm marble lands in the wrong bin. Which setting directly changes that decision?',
        ),
        prompt: t('Önce neyi ayarlarsın?', 'What would you adjust first?'),
        options: [
          t('Boyut eşiğini', 'Size threshold'),
          t('Arama adımını', 'Search step'),
          t('Puanı', 'Score'),
        ],
        icons,
        correct: 0,
        why: t(
          'Ölçülen çap eşiğe eşit ya da ondan büyükse bilye sağa gider.',
          'The sorter sends a marble right if its measured diameter meets or exceeds the threshold.',
        ),
      },
      {
        lead: t(
          'Makine hep 8 mm arayla yeni eşikler deniyor. En iyi ayarın üzerinden atlıyor. Artık değişmesi gereken ne?',
          'The machine tries new thresholds 8 mm apart. It keeps jumping over the best one. What should change now?',
        ),
        prompt: t('Nasıl daha ince arar?', 'How can the search get finer?'),
        options: [
          t('Puanı sil', 'Erase the score'),
          t('Adımı küçült', 'Shrink the step'),
          t('Kutuları değiştir', 'Swap bins'),
        ],
        icons: [ChartColumn, Settings2, ArrowUpDown],
        correct: 1,
        why: t(
          'Bir sonraki turda hangi ayarların denenebileceğini değiştirdin.',
          'You changed which settings the machine can try in the next round.',
        ),
      },
      {
        lead: t(
          'Makine artık aynı on bilyeyi kusursuz ayırıyor. Başka bilyelerde de iyi çalıştığını nasıl anlayabiliriz?',
          'The sorter now gets the same ten marbles right every time. How could we tell whether it works with others?',
        ),
        prompt: t('Hangi sınama daha güvenilir?', 'Which check is stronger?'),
        options: [
          t('Aynı bilyeler', 'Same marbles'),
          t('Daha çok tur', 'More rounds'),
          t('Yeni bilyeler', 'Fresh marbles'),
        ],
        icons: [Repeat2, Gauge, FlaskConical],
        correct: 2,
        why: t(
          'Kararları verirken hiç kullanmadığın örnekler, eski denemelere özel bir ayarı açığa çıkarabilir.',
          'Examples kept out of every decision can reveal a setting tailored to old trials.',
        ),
      },
    ],
    intro: [
      t(
        'Bir makine ayarlarını deneyerek düzeltebilir. Peki ya yeni ayarları nasıl bulduğunu da değiştirebilirse? Bugün seçtiği yöntem yarın kendi yerine geçecek yöntemi arar.',
        'A machine can improve a setting by trial and error. What if it can also change how it searches? The method it selects today helps find its own successor tomorrow.',
      ),
      t(
        'Görev bilyeleri ayırmak. Eşik kararı belirliyor. Arama adımı hangi eşiklerin deneneceğini belirliyor. Bir turda seçilen arama kuralı sonraki turun adaylarını üretince döngü kendi yöntemine geri dönüyor.',
        'The task is sorting. A threshold makes the decision. A search step determines which thresholds get tried. When the selected search rule proposes the next round of candidates, the loop reaches back into its own method.',
      ),
      t(
        'Durumu (çözücü, geliştirici) olarak yaz. Geliştirici, kendi ardılını da içeren değişiklikler önerir. Dışarıdan sabitlenen değerlendirme ve bütçeyle seçilen ardıl yeni önerileri üretir. Bu örnek küçük bir yöntem ailesiyle sınırlı. Sürekli hızlanma sonucu çıkmaz.',
        'Write the state as (solver, improver). The improver proposes changes including a successor to itself. Selection uses an external criterion and budget. The successor generates the next proposals. This finite family gives no guarantee of continued acceleration.',
      ),
    ],
    steps: [
      {
        name: task,
        icon: Split,
        title: t('İyi bir sonuç ne demek?', 'What counts as a good result?'),
        copy: [
          t(
            'Gerçek çapı en az 15 mm olan bilyeyi sağa, daha küçüğünü sola gönder. Her doğru kutu bir puan. Renk bu oyunda ipucu vermiyor.',
            'Send a marble right if its true diameter is at least 15 mm and left otherwise. Each correct bin earns a point. Colour gives no hint in this game.',
          ),
          t(
            'Etiketi gerçek çap verir. Makine yalnız ölçümünü okur. Bu ikisi ayrışırsa doğru bir kural bile yanlış kutuyu seçebilir.',
            'True diameter supplies the label. The machine sees only its measurement. A mismatch can mislead even a sensible rule.',
          ),
          t(
            'Her örnekte etiket y = 1[d ≥ 15], tahmin ŷ = 1[x ≥ θ]. d gerçek çap, x ölçümdür. Amaç, yeni örneklerde doğru karar olasılığını artırmaktır.',
            'Each label is y = 1[d ≥ 15]. The prediction is ŷ = 1[x ≥ θ]. Here d is true diameter and x is its reading. We want a higher probability of correct decisions on fresh samples.',
          ),
        ],
        example: t(
          'Eşik 13 mm ise 14 mm’lik bilye sağa kayar. Gerçek çapına göre solda olmalı.',
          'With a 13 mm threshold, a 14 mm marble rolls right. Its true diameter calls for the left bin.',
        ),
      },
      {
        name: proposal,
        icon: Search,
        title: t('Yeni ayarı kim buluyor?', 'Who finds the next setting?'),
        copy: [
          t(
            'Makine eşiği biraz azaltıp biraz artırır. Daha çok bilye doğru yere gidiyorsa yeni ayarı tutar.',
            'The machine tries a smaller threshold and a larger one. It keeps a change if more marbles reach the correct bin.',
          ),
          t(
            'Sabit yöntem her turda aynı uzaklıkları dener. Bir yanıtı yeniden yazmak veya bir eşiği değiştirmek, aday üreten yöntemi olduğu gibi bırakabilir.',
            'A fixed method probes the same distances each round. Revising an answer or changing a threshold can leave the proposal method untouched.',
          ),
          t(
            'Sabit arama θ ± s ve θ ± 2s noktalarını puanlar. s = 8 için bütün erişilebilir değerler başlangıçla aynı 8’lik ızgarada kalır.',
            'Fixed search scores θ ± s and θ ± 2s. With s = 8 all reachable values stay on the same grid of spacing eight as the initial value.',
          ),
        ],
        example: t(
          '4’ten 8’er 8’er gidersen 12 ve 20’ye ulaşırsın. 15 arada kalır.',
          'Start at 4 and move in eights. You can reach 12 and 20, skipping 15.',
        ),
      },
      {
        name: cycle,
        icon: Repeat2,
        title: t('Yöntem de değişebilir mi?', 'Can the method change too?'),
        copy: [
          t(
            'Makine yarım adımları da dener. Daha kısa adım işe yararsa bir sonraki turu bu adımla yürütür.',
            'The machine also tests half steps. If a shorter step works better it uses that step to run the next round.',
          ),
          t(
            'Her aday bir eşik ve onu üreten adımı taşır. Eşit puanda eşiği koruyup adımı küçültürüz. Bu, bir sonraki aramayı değiştiren bir tasarım tercihidir.',
            'Each candidate carries a threshold and the step that generated it. When scores stall we keep the threshold and shrink the step. This design choice changes the next search.',
          ),
          t(
            'Gₛ, (θ ± s, s) ve (θ ± h, h) önerir. h = max(1, ⌊s/2⌋). Kazanan Gₕ olursa sonraki adayları Gₕ üretir. Üst seçim kuralını insan yazdı. Sistemin kendi kodunu serbestçe değiştirdiği varsayılmıyor.',
            'Gₛ proposes (θ ± s, s) and (θ ± h, h), where h = max(1, ⌊s/2⌋). If Gₕ wins, Gₕ makes the next proposals. The outer selection rule is human-written. This is a constrained model of changing an improver.',
          ),
        ],
        example: t(
          '12’den 4 mm ilerleyip 16’yı seçince yeni arama 4 ve 2 mm uzaklıkları sınar.',
          'Selecting 16 by moving 4 mm from 12 lets the next search probe distances of 4 and 2 mm.',
        ),
      },
      {
        name: trial,
        icon: Scale,
        title: t('Gelişim hangi örnekte sürüyor?', 'Does the gain transfer?'),
        copy: [
          t(
            'Ayarı kilitle. Önceden ayırdığın bilyelerle eski ve yeni sürümü karşılaştır. Geriye gittiysen eski sürümü saklamış olman işe yarar.',
            'Lock the setting. Compare both versions on marbles you set aside. If performance drops, it helps to have saved the previous version.',
          ),
          t(
            'Aynı sınavın sonucuna bakarak ayar yapmaya devam edersen artık o sınav da geliştirmeye katılır. Son kontrol için yeni örnek gerekir.',
            'If you tune after looking at the test, that test becomes part of development. A final check needs fresh examples.',
          ),
          t(
            'Arama bütçesini, veri dağılımını ve değerlendirme maliyetini belirt. Tek bir küçük testteki fark, birçok yeni görevde beklenen kazancı göstermez. Tekrarlanan seçimin yanlılığını bağımsız değerlendirmeyle sınırla.',
            'Specify the search budget, data distribution and evaluation cost. A gap on one tiny test cannot establish the expected gain across new tasks. Use independent evaluation to limit selection bias.',
          ),
        ],
        example: t(
          'Bir ölçer çapı 3 mm fazla gösterir. Bu ölçere uyan eşik, doğru ölçüm yapan başka bir tezgahta başarısız olabilir.',
          'One instrument overreads by 3 mm. A threshold tuned to it may fail at a correctly calibrated bench.',
        ),
      },
    ],
    quiz: {
      lead: '',
      prompt: t(
        'Hangi seçim sonraki adayları üreten yöntemi değiştirir?',
        'Which choice changes the method that generates future candidates?',
      ),
      options: [
        t('Aynı yanıtı oku', 'Read the answer'),
        t('Yeni adımı devral', 'Inherit a new step'),
        t('Puanı göster', 'Show the score'),
      ],
      icons: [BookOpen, Settings2, Eye],
      correct: 1,
      why: t(
        'Yeni adım, sonraki turda erişilebilen eşikleri değiştirir.',
        'A new step changes the thresholds reachable next round.',
      ),
    },
    experiments: [
      ['sort', t('Ayır', 'Sort')],
      ['recursive', t('Yöntemi değiştir', 'Change method')],
      ['review', t('Sına', 'Test')],
    ],
    papers: [
      {
        year: 2003,
        title:
          'Goedel Machines: Self-Referential Universal Problem Solvers Making Provably Optimal Self-Improvements',
        authors: 'Jürgen Schmidhuber · arXiv',
        link: 'https://arxiv.org/abs/cs/0309048',
        focus: theory,
        finding: t(
          'Bir değişikliğe geçmenin beklenen yararını biçimsel olarak kanıtlamaya dayanan bir tasarım.',
          'A design that requires a formal proof of the expected utility of switching to a modification.',
        ),
        boundary: t(
          'Sonuç aksiyomlara, hedefe ve bulunabilen kanıtlara bağlıdır.',
          'The result depends on the axioms, objective and available proofs.',
        ),
      },
      {
        year: 2023,
        title: 'Self-Taught Optimizer (STOP): Recursively Self-Improving Code Generation',
        authors: 'Eric Zelikman, Eliana Lorch, Lester Mackey, Adam Tauman Kalai · arXiv',
        link: 'https://arxiv.org/abs/2310.02304',
        focus: method,
        finding: t(
          'Bir dil modelini çağıran iyileştirme programı kendi yeni sürümlerini önerir.',
          'An improvement program that calls a language model proposes new versions of itself.',
        ),
        boundary: t(
          'Temel model sabit kalır. Kazanç, kullanılan görevler ve puanlayıcılarla ölçülür.',
          'The base model stays fixed. Gains are evaluated on specific tasks and scoring functions.',
        ),
      },
      {
        year: 2025,
        title: 'Darwin Godel Machine: Open-Ended Evolution of Self-Improving Agents',
        authors: 'Jenny Zhang, Shengran Hu, Cong Lu, Robert Lange, Jeff Clune · arXiv',
        link: 'https://arxiv.org/abs/2505.22954',
        focus: method,
        finding: t(
          'Kodlama ajanlarının değişikliklerini deneyip bir aday arşivinden yeni dallar geliştirir.',
          'The system tests edits to coding agents and branches from an archive of candidates.',
        ),
        boundary: t(
          'Kıyaslama sonuçları her görevde güvenli gelişim garantisi vermez.',
          'Benchmark results cannot ensure safe gains on every task.',
        ),
      },
      {
        year: 2023,
        title: 'Large Language Models Cannot Self-Correct Reasoning Yet',
        authors: 'Jie Huang et al. · arXiv',
        link: 'https://arxiv.org/abs/2310.01798',
        focus: evidence,
        finding: t(
          'Çalışmadaki görevlerde dış geri bildirim olmadan yeniden denemek bazı yanıtları bozabildi.',
          'On tasks studied here, retrying without external feedback sometimes degraded the answer.',
        ),
        boundary: t(
          'Belirli modellerin akıl yürütme deneyleriyle sınırlı.',
          'The experiments cover particular models and reasoning tasks.',
        ),
      },
      {
        year: 2015,
        title: 'Generalization in Adaptive Data Analysis and Holdout Reuse',
        authors: 'Cynthia Dwork et al.',
        link: 'https://arxiv.org/abs/1506.02629',
        focus: evidence,
        finding: t(
          'Aynı sınama verisinin sonuçlarına göre seçim yapmanın yol açtığı aşırı uyumu inceler.',
          'Studies overfitting caused by adapting choices to results from a reused holdout.',
        ),
        boundary: t(
          'Burada makaledeki yeniden kullanım mekanizması uygulanmıyor.',
          'This lab does not implement the paper’s reuse mechanism.',
        ),
      },
    ],
    glossary: [
      [
        t('Çözücü', 'Solver'),
        t(
          'Görevi yerine getiren kısım. Burada bilyeyi bir kutuya yollar.',
          'The part that performs the task. Here it sends a marble to a bin.',
        ),
      ],
      [
        t('Geliştirici', 'Improver'),
        t(
          'Çözücüye veya kendi yöntemine aday değişiklikler önerir.',
          'Proposes changes to a solver or its own method.',
        ),
      ],
      [
        t('Eşik', 'Threshold'),
        t(
          'Sağ kutuya geçmek için gereken en küçük ölçüm.',
          'The minimum reading that sends a marble to the right bin.',
        ),
      ],
      [
        t('Adım', 'Step'),
        t('Yeni eşikleri denemek için kullanılan uzaklık.', 'Distance used to probe new thresholds.'),
      ],
      [
        t('Özyineleme', 'Recursion'),
        t(
          'Geliştirme yönteminin kendi ardılını üretmeye katılması.',
          'Here the improvement method helps produce its own successor.',
        ),
      ],
      [
        t('Öz düzeltme', 'Self-correction'),
        t(
          'Bir çıktıyı gözden geçirip değiştirme. Üretim yöntemi sabit kalabilir.',
          'Revising an output. The method that produced it may stay fixed.',
        ),
      ],
      [
        t('Vekil ölçüt', 'Proxy metric'),
        t(
          'Asıl amaç yerine ölçebildiğimiz puan. Yeni bilyeler için eski bilyelerin puanını kullanmak gibi.',
          'A measurable stand-in for the real goal, such as using old results to predict performance on new marbles.',
        ),
      ],
      [
        t('Saklı küme', 'Holdout'),
        t('Aday seçimine hiç girmeyen örnekler.', 'Samples kept out of candidate selection.'),
      ],
      [
        t('Dağılım kayması', 'Distribution shift'),
        t(
          'Geliştirme ve kullanım örneklerinin farklı özellikler göstermesi.',
          'Development and deployment examples have different properties.',
        ),
      ],
      [
        t('Geri alma', 'Rollback'),
        t('Kaydedilen önceki sürüme dönmek.', 'Restoring a saved earlier version.'),
      ],
    ],
    related: [
      ['/dgm/?lang=' + t('tr', 'en'), 'DGM · Darwin Gödel Machine'],
      ['/hns/' + t('tr', 'en') + '/', t('Ajan sistemi', 'Agent harness')],
      ['/evl/' + t('tr', 'en') + '/', t('Değerlendirme', 'Evaluation')],
      ['/prh/?lang=' + t('tr', 'en'), 'PRH Lab'],
    ],
    limit: t(
      'Bu sınırlı benzetimde yalnız sayısal ayarlar değişir. Kod üretilmez, dil modeli çağrılmaz.',
      'This bounded simulation changes numerical settings only. It generates no code and calls no language model.',
    ),
  }
}
