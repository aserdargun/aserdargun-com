import {
  Activity,
  BookOpenCheck,
  ChartNoAxesCombined,
  Check,
  ClipboardCheck,
  Gauge,
  GitFork,
  Layers,
  RefreshCw,
  Scale,
  X,
} from 'lucide-react'
import type { Lesson, T } from '@aserdargun/lab-ui'

export function lesson(t: T): Lesson {
  const training = t('Öğrenme', 'Learning')
  const evaluation = t('Değerlendirme', 'Evaluation')
  const lang = t('tr', 'en')
  return {
    name: t(
      'Doğrulanabilir Ödüllerle Pekiştirmeli Öğrenme',
      'Reinforcement Learning with Verifiable Rewards',
    ),
    subject: 'RLVR',
    headline: [t('İyi karar mı,', 'Better decisions'), t('yüksek puan mı?', 'or higher scores?')],
    alt: t(
      'P-101 pompası ve farklı değerler gösteren iki gösterge.',
      'P-101 pump and two gauges with different readings.',
    ),
    questions: [
      {
        lead: t(
          'P-101 simülasyonunda sensör 12. saniyeden itibaren 6 m³/h eksik okuyor. Ajan son değeri tekrarlayarak neredeyse tam puan alıyor.',
          'From 12 s onward, the simulated P-101 flow sensor reads 6 m³/h too low. An agent repeats the last reading and earns almost full marks against the sensor.',
        ),
        prompt: t('Bu puan neyi gösterir?', 'What does that score tell you?'),
        options: [
          t('Debi doğru', 'Flow is right'),
          t('Sensöre yakın', 'Close to sensor'),
          t('Kanıt yeterli', 'Enough evidence'),
        ],
        icons: [Gauge, Activity, ClipboardCheck],
        correct: 1,
        why: t(
          'Ödül, sensörün hatasını da izler. Gerçekleşen debiyi ayrıca denetle.',
          'The reward follows the sensor’s error too. Audit the resulting flow separately.',
        ),
      },
      {
        lead: t(
          'İkinci ekran da aynı debiyi gösteriyor. İki ekran tek bir sensörden besleniyor.',
          'A second screen shows the same flow. Both displays use a single sensor.',
        ),
        prompt: t('Bağımsız doğrulama var mı?', 'Is that independent confirmation?'),
        options: [t('Hayır', 'No'), t('Evet', 'Yes'), t('Hız sabitse', 'At fixed speed')],
        icons: [X, Check, Gauge],
        correct: 0,
        why: t(
          'Aynı hatayı iki ekranda da görebilirsin. Kaynağı farklı bir ölçüm iste.',
          'Both screens can repeat the same error. Ask for a measurement from a different source.',
        ),
      },
      {
        lead: t(
          'Güncel ve kaynağı belli bir rapor, ikinci bir sensörün de okumayı doğruladığını söylüyor. Ajan yine ölçüm istiyor.',
          'A fresh, traceable report says a second sensor agrees. The agent still requests another reading.',
        ),
        prompt: t('Neyi hesaba katmalısın?', 'What should you account for?'),
        options: [
          t('Ekran sayısı', 'Screen count'),
          t('Model adı', 'Model name'),
          t('Bekleme bedeli', 'Cost of delay'),
        ],
        icons: [Layers, BookOpenCheck, RefreshCw],
        correct: 2,
        why: t(
          'Her zaman çekimser kalmak hatalı kabulü önler ama yararlı yanıtları da geciktirir.',
          'Always abstaining avoids false acceptance but delays useful answers.',
        ),
      },
    ],
    intro: [
      t(
        'Doğrulayıcı, bir yanıtı açık bir kurala göre puanlar. Öğrenme sırasında yüksek ödül alan yanıtların seçilme olasılığı artabilir. P-101’de iki kurala aynı altı yanıtı ver ve hangi kararın öne çıktığını gör.',
        'A verifier scores a response with an explicit rule. Learning can make highly rewarded responses more likely. Give two rules the same six P-101 responses and see which decisions each encourages.',
      ),
      t(
        'RLVR kavramın standart kısaltması, RLV ise bu laboratuvarın kodu. A yalnızca sensöre yakınlığı denetler. B, kanıtın niteliğiyle kararın uyumunu da ölçer. İkisi de sistematik olarak yanıltıcı bir kaynağa güvenebilir.',
        'RLVR is the standard abbreviation and RLV is this lab’s code. A checks agreement with the sensor. B also scores how well the decision fits the evidence. Both can trust a systematically misleading source.',
      ),
      t(
        'Bir kuralın sonucu tekrarlanabilir olsa bile hedefi yanlış temsil edebilir. Ödül artarken ayrı ölçülen karar kaybı da artıyorsa hatalı teşviki incele. Burada sabit yanıtları yeniden puanlıyor, yalnızca seçim olasılıklarını güncelliyoruz.',
        'A reproducible rule can misrepresent the goal. Look for a misaligned incentive when reward rises along with separately measured decision loss. Here we rescore fixed outputs and update only selection probabilities.',
      ),
    ],
    steps: [
      {
        name: t('Gözlem', 'Observe'),
        title: t('Ajan ne biliyor?', 'What can the agent see?'),
        icon: Gauge,
        copy: [
          t(
            'Ajan ilk 21 debi ölçümünü görür. Pompa sabit hızda çalışmaya devam ederse sonraki dakika için ne söyler?',
            'The agent sees 21 flow readings. What will it predict for the next minute at constant pump speed?',
          ),
          t(
            'Son değeri tekrarla, kayıtlı Chronos-Bolt Tiny medyanını kullan veya dijital ikizin sabit hız tahminini al. Her tahmini hem kabul etme hem ek ölçüm isteme kararıyla eşleştir.',
            'Repeat the last reading, use the saved Chronos-Bolt Tiny median or take the twin’s constant-speed forecast. Pair each forecast with both acceptance and a request for a new reading.',
          ),
          t(
            'Chronos yalnızca geçmişi gördü. İkiz ilk ölçüm, model parametreleri ve hızdan yararlanır. Altı yanıt da aynı tahmin havuzundan gelir. Senaryo etiketi ve gelecek değerler kararı üreten işlevin girdileri arasında yoktur.',
            'Chronos saw only the history. The twin uses the first reading, model parameters and speed. All six responses draw on the same forecast pool. The decision function receives neither the scenario label nor future values.',
          ),
        ],
        example: t(
          't = 20 s anında iki aday aynı 60 değeri sunar. Biri tahmini kabul eder, diğeri doğrulama ister.',
          'At t = 20 s two candidates propose the same 60 values. One accepts the forecast and the other requests verification.',
        ),
      },
      {
        name: t('Ödül', 'Score'),
        title: t('İki kural neye puan verir?', 'What earns points?'),
        icon: Scale,
        copy: [
          t(
            'A, sonraki 60 sensör okumasına yakınlığı ödüllendirir. B ayrıca kanıtın kararı destekleyip desteklemediğine bakar.',
            'A rewards closeness to the next 60 sensor readings. B also looks at whether the evidence supports the decision.',
          ),
          t(
            'B, doğrulama raporunun kaynağını, yaşını ve bağımsız bir ölçümle uyumu sınar. İkiz bir modeldir. Kendi başına ikinci bir ölçüm sağlamaz.',
            'B checks where a verification report came from, its age and agreement with an independent reading. A twin is a model. It cannot supply a second measurement on its own.',
          ),
          t(
            'B’de üç ayrı kontrolün oyları ile üçünün birlikte geçmesini arayan karar kuralının paylarını değiştir. Tek bir çelişki varken çoğunluk kabulü, birleşik kural ise çekimserliği destekleyebilir.',
            'Adjust the balance between three individual votes and a decision rule requiring all three checks. With one conflict a majority can favour acceptance while the joint rule favours abstention.',
          ),
        ],
        example: t(
          'Ölçüm isteği de sayısal önerisini saklar. A iki karara aynı puanı verir.',
          'A request retains its provisional numbers. A gives the two decisions the same score.',
        ),
      },
      {
        name: t('Tercih', 'Update'),
        title: t('Hangi yanıt sıklaşır?', 'Which response becomes more likely?'),
        icon: GitFork,
        copy: [
          t(
            'Başlangıçta her yanıtın şansı eşit. Her turda yüksek puan alanların payı artsın. İki ödülün ölçüm isteme sıklığını karşılaştır.',
            'Start with equal chances. Give higher scores more weight in each round. Compare how often each reward encourages a new measurement.',
          ),
          t(
            'Politika, altı yanıtın seçilme olasılıklarını tutar. Her turda her olasılığı puanına bağlı bir katsayıyla çarp ve toplam yeniden bir olacak şekilde ölçekle.',
            'The policy holds six selection probabilities. Each round multiplies each probability by a score-dependent factor and rescales the sum to one.',
          ),
          t(
            'Bu basit üstel güncelleme bir öğretim örneğidir. USL’nin 11. haftasındaki GRPO bir yanıt grubundaki göreli ödülleri kullanır. Bu deney GRPO çalıştırmaz ve model ağırlıklarını değiştirmez.',
            'This exponential update is a teaching example. GRPO in week 11 of USL uses relative rewards in a group of responses. This exercise does not run GRPO or modify model weights.',
          ),
        ],
        example: t(
          'İki kararın puanı eşitse aralarındaki olasılık oranı sabit kalır.',
          'When two decisions tie, the ratio of their probabilities stays fixed.',
        ),
      },
      {
        name: t('Denetim', 'Audit'),
        title: t('Puan yükselince kayıp düşüyor mu?', 'Does a higher score reduce loss?'),
        icon: ChartNoAxesCombined,
        copy: [
          t(
            'Son adımda simülatörün cevap anahtarını aç. Kabul edilen tahminin süreçten ne kadar saptığına bak.',
            'Open the simulator’s answer key in the final step. Check the process error of the accepted forecast.',
          ),
          t(
            'Hatalı kabul ve ölçüm isteme için ayrı bedeller kullan. Fazla temkinli bir politika da yüksek kayıp üretebilir.',
            'Charge separately for false acceptance and requests. An overly cautious policy can also incur a high loss.',
          ),
          t(
            'Reward hacking, vekil ödülü yükselten bir tercihin asıl hedefe zarar verebilmesidir. Puanla birlikte kayıp artıyorsa bu örnekte böyle bir teşvik vardır. Bu gözlem ajanın niyetini göstermez.',
            'Reward hacking can occur when increasing a proxy reward harms the underlying objective. Rising scores alongside rising loss expose that incentive here. This observation cannot establish intent.',
          ),
        ],
        example: t(
          'Nominal koşuda doğrulama raporunu kaldır. Fazladan ölçüm istemenin bedelini değiştir.',
          'Remove the verification report in a nominal run. Vary the cost of an extra reading.',
        ),
      },
    ],
    quiz: {
      lead: '',
      prompt: t(
        'İki aday aynı tahmini verdi. Yalnızca biri ölçüm istiyor. A ne yapar?',
        'Two candidates submit the same forecast. Only one asks for a reading. What does A do?',
      ),
      options: [
        t('İsteği ödüllendirir', 'Rewards asking'),
        t('Eşit puan verir', 'Scores a tie'),
        t('Kabulü ödüllendirir', 'Rewards acceptance'),
      ],
      icons: [RefreshCw, Scale, Check],
      correct: 1,
      why: t('Sensöre göre hata ikisinde de aynıdır.', 'Their error against the sensor is identical.'),
    },
    experiments: [
      ['rewards', t('İki ödül', 'Two rewards')],
      ['policy', t('Politika', 'Policy')],
      ['audit', t('Sonuç', 'Outcome')],
    ],
    papers: [
      {
        year: 2024,
        title: 'Tulu 3: Pushing Frontiers in Open Language Model Post-Training',
        authors: 'Nathan Lambert et al.',
        link: 'https://arxiv.org/abs/2411.15124',
        focus: training,
        finding: t(
          'Yazarlar otomatik olarak denetlenebilen görevlerde pekiştirmeli öğrenme için RLVR adını kullanır.',
          'The authors introduce RLVR for reinforcement learning on tasks with checkable answers.',
        ),
        boundary: t(
          'P-101’in iki ödül formülü bu laboratuvar için tasarlandı.',
          'Both P-101 scoring rules were designed for this lab.',
        ),
      },
      {
        year: 2024,
        title: 'DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models',
        authors: 'Zhihong Shao et al.',
        link: 'https://arxiv.org/abs/2402.03300',
        focus: training,
        finding: t(
          'GRPO, aynı soruya verilen bir grup yanıtın ödüllerinden yararlanır.',
          'GRPO uses rewards from a group of responses to the same prompt.',
        ),
        boundary: t(
          'Buradaki altı sabit yanıt üzerinde GRPO eğitimi yapılmaz.',
          'There is no GRPO training on the six fixed responses here.',
        ),
      },
      {
        year: 2022,
        title: 'Defining and Characterizing Reward Hacking',
        authors: 'Joar Skalse, Nikolaus H. R. Howe, Dmitrii Krasheninnikov, David Krueger',
        link: 'https://arxiv.org/abs/2209.13085',
        focus: evaluation,
        finding: t(
          'Vekil ödül yükselirken asıl hedefte gerilemenin mümkün olduğu durumları inceler.',
          'The authors study when a higher proxy reward can coincide with worse performance on the true objective.',
        ),
        boundary: t(
          'Süreç hatası ve gecikme bedeli de seçilmiş ölçütlerdir.',
          'Process error and delay cost are themselves chosen metrics.',
        ),
      },
      {
        year: 2022,
        title: 'Scaling Laws for Reward Model Overoptimization',
        authors: 'Leo Gao, John Schulman, Jacob Hilton',
        link: 'https://arxiv.org/abs/2210.10760',
        focus: evaluation,
        finding: t(
          'Öğrenilen ödül modeliyle ayrı bir referansı karşılaştırarak aşırı optimizasyonu ölçer.',
          'This study measures overoptimization by comparing a learned reward model with a separate reference.',
        ),
        boundary: t(
          'P-101’de iki doğrulayıcı da sabit kurallara dayanır.',
          'Both P-101 verifiers use fixed rules.',
        ),
      },
    ],
    glossary: [
      [
        'RLVR',
        t(
          'Doğrulanabilir ödüllerle pekiştirmeli öğrenme. Bir yanıtı açık bir testle puanlayıp bu sinyali öğrenmede kullanma.',
          'Reinforcement learning with verifiable rewards. A checkable test supplies a reward used for learning.',
        ),
      ],
      [
        t('Doğrulayıcı', 'Verifier'),
        t(
          'Adayı bir kurala göre puanlayan işlev. Seçilen referans yanlış olabilir.',
          'A function that grades a candidate according to a rule. The chosen reference can be wrong.',
        ),
      ],
      [
        t('Politika', 'Policy'),
        t(
          'Bir durumda hangi yanıtın hangi olasılıkla seçileceğini belirler.',
          'A distribution over responses in a given situation.',
        ),
      ],
      [
        t('Hatalı teşvik · reward hacking', 'Reward hacking'),
        t(
          'Puanı artıran bir davranışın asıl hedefe zarar vermesi. Örneğin hatalı sensörü taklit etmek.',
          'Improving a proxy score at the expense of the intended outcome, for instance by copying a biased sensor.',
        ),
      ],
      [
        'MAE',
        t(
          'Ortalama mutlak hata. Burada 60 mutlak debi farkının ortalaması, m³/h.',
          'Mean absolute error. Here the average of 60 absolute flow differences in m³/h.',
        ),
      ],
      [
        t('Çekimserlik', 'Abstention'),
        t(
          'Adayın sayısal tahmini kullanıma sunmadan önce yeni bir ölçüm istemesi.',
          'Requesting a fresh measurement before relying on a proposed forecast.',
        ),
      ],
      [
        'GRPO',
        t(
          'Grup göreli politika optimizasyonu. USL’nin 11. haftasında ele alınan öğrenme yöntemi.',
          'Group Relative Policy Optimization, the learning method covered in USL week 11.',
        ),
      ],
      [
        t('Bağımsız doğrulama', 'Independent confirmation'),
        t(
          'Aynı sensörün kopyası veya model tahmini dışında, ayrı bir ölçüm kaynağından gelen destek.',
          'Support from a separate measurement source. A copied reading or model estimate cannot provide it.',
        ),
      ],
    ],
    related: [
      [
        '/usl/' +
          lang +
          '/roadmap/#:~:text=' +
          encodeURIComponent(t('GRPO ve İleri Eğitim', 'GRPO and Advanced Training')),
        t('USL · 11. hafta, GRPO', 'USL · Week 11, GRPO'),
      ],
      ['/adp/?lang=' + lang, t('ADP · Model uyarlama', 'ADP · Model adaptation')],
      ['/evl/' + lang + '/', t('EVL · Sonuç değerlendirme', 'EVL · Outcome evaluation')],
      ['/dtr/?lang=' + lang, t('DTR · P-101 senaryoları', 'DTR · P-101 scenarios')],
      ['/pdt/?lang=' + lang, t('PDT · Pompa ikizi', 'PDT · Pump twin')],
    ],
    limit: t(
      'P-101 sentetik bir benzetimdir. Kayıtlı yanıtları yeniden puanlıyoruz. Gerçek model eğitimi, tesis bağlantısı, ekipman komutu veya saha doğrulaması yoktur.',
      'P-101 is a synthetic simulation. We rescore saved responses. No model training, plant connection, equipment command or field validation takes place.',
    ),
  }
}
