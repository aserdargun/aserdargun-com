import {
  Apple,
  Circle,
  CircleDot,
  Layers,
  ScanText,
  Shapes,
  Shuffle,
  SlidersHorizontal,
  Waypoints,
} from 'lucide-react'
import type { Lesson, T } from '@aserdargun/lab-ui'
export function lesson(t: T): Lesson {
  const papers = t('Arka plan', 'Background'),
    techniques = t('Ölçüm', 'Measurement'),
    models = t('Modeller', 'Models')
  const red = t('Kırmızı top', 'Red ball'),
    green = t('Yeşil elma', 'Green apple'),
    blue = t('Mavi top', 'Blue ball')
  return {
    name: t('Platonik Temsil Teoremi', 'Platonic Representation Theorem'),
    headline: [t('İki görünüm,', 'Two views,'), t('tek harita.', 'one map.')],
    alt: t(
      'Soldan sağa kırmızı elma, yeşil elma, kırmızı top ve mavi top.',
      'From left to right, a red apple, a green apple, a red ball and a blue ball.',
    ),
    questions: [
      {
        lead: t(
          'Bir model fotoğrafı, diğeri sahnenin tarifini görüyor. İkisi de kırmızı elmayı rengine göre eşleştirirse hangi nesneyi seçer?',
          'One model sees the photo. Another reads its description. If both match the red apple by colour, which object will they pick?',
        ),
        prompt: t('Renge göre hangisi en yakın?', 'Which is closest by colour?'),
        options: [green, red, blue],
        icons: [Apple, Circle, CircleDot],
        correct: 1,
        why: t(
          'İkisi de kırmızı. Bu ölçümde topun yenilebilir olup olmaması hiç rol oynamadı.',
          'Both are red. The measurement ignores whether you could eat the object.',
        ),
      },
      {
        lead: t(
          'Aynı kırmızı elmayı bu kez bir manavın gözüyle incele. Meyveleri türlerine göre diziyorsun.',
          'Keep the same red apple. Now sort the display as a grocer would, grouping items by kind.',
        ),
        prompt: t('Aynı türden olan hangisi?', 'Which one is the same kind?'),
        options: [green, blue, red],
        icons: [Apple, CircleDot, Circle],
        correct: 0,
        why: t(
          'İki elmanın renkleri farklı. Tür bilgisi ağırlık kazanınca komşu değişti.',
          'The apples differ in colour. Giving more weight to kind changed the nearest neighbour.',
        ),
      },
      {
        lead: t(
          'İki model de elmaları yan yana koydu. Bir model dokuyu, öbürü etiketteki kelimeleri kullanmış olabilir.',
          'Two models put the apples together. One might use surface texture while the other reads the words on a label.',
        ),
        prompt: t('Hangi bilgi kesin?', 'What do we know for sure?'),
        options: [t('Aynı kural', 'Same rule'), t('Aynı sayı', 'Same values'), t('Aynı çift', 'Same pair')],
        icons: [SlidersHorizontal, Layers, Waypoints],
        correct: 2,
        why: t(
          'Bu eşleşmeyi gördük. Modellerin diğer nesneleri de aynı şekilde düzenlediğini göstermek için daha çok örnek gerekir.',
          'We saw one match. We need more examples to know if the models organise other objects similarly.',
        ),
      },
    ],
    intro: [
      t(
        'Bir JEPA fotoğraflardan, diğeri yazılardan öğreniyor. Aynı sahneleri ayırt edebiliyor ve sahneler arasında aynı ilişkileri öğreniyorlarsa, belirli koşullarda haritaları tek bir dönüşümle üst üste gelir. Aynı ayar tüm sahnelere uygulanır.',
        'One JEPA learns from images, another from text. When both distinguish the scenes and learn from the same relationships, their maps can coincide under specific conditions. One transformation must work across every scene.',
      ),
      t(
        'Her JEPA kendi ortamındaki pozitif çiftleri, yani yakın temsil etmesi istenen gözlemleri kullanır. İki ortam aynı dünya ilişkilerini aynı sıklıkla görürse ve en iyi çözüm yön seçimi dışında tekse, kodlar döndürme veya yansıma ile eşleşir.',
        'Each JEPA uses positive pairs within its own modality. These are observations it should represent close together. If both use the same distribution of world relations and the optimum is unique up to orientation, one rotation or reflection aligns their codes.',
      ),
      t(
        'Teorem 1, sonlu bir dünyada birebir gözlem dönüşümleri ve ortak pozitif çift dağılımı varsayar. Aynı boyuttaki, ortogonal dönüşüme duyarsız amacın popülasyon minimumları yön dışında tekse fₘ* ∘ gₘ = Qₘ h* ve QₘᵀQₘ = I. Bu, bağımsız eğitilmiş her ağ için bir garanti vermez.',
        'Theorem 1 assumes injective observations of a finite world and a shared distribution of positive state pairs. With equal dimensions and a common orthogonally invariant objective whose population minima are unique up to orientation, fₘ* ∘ gₘ = Qₘ h* with QₘᵀQₘ = I. Arbitrary independently trained networks carry no such guarantee.',
      ),
    ],
    steps: [
      {
        name: t('Sahne', 'Scene'),
        icon: ScanText,
        title: t('Bir sahne, iki anlatım', 'One scene, two accounts'),
        copy: [
          t(
            'Fotoğrafını gördüğün kırmızı elmayı bir arkadaşın tarifinden de bulabilir misin? “Bir şey var” derse hangi nesneyi kastettiğini bilemezsin.',
            'Could you identify the red apple from a friend’s description? “There is something” leaves you guessing which object they meant.',
          ),
          t(
            'Bir görünüm resim, diğeri yazı olabilir. Temel teoremde her biri tek başına hangi dünya durumunda olduğunu ayırt etmeye yeter.',
            'One view might be an image and another text. The base theorem requires each observation to distinguish the underlying world state on its own.',
          ),
          t(
            'Sonlu Z üzerinde p(z)>0. Her m için gₘ birebir, dolayısıyla x = gₘ(z) durumu belirler. Bir altyazı farklı sahneler için aynıysa bu varsayım bozulur.',
            'For finite Z with p(z)>0, every rendering gₘ is injective, so x = gₘ(z) determines the state. Reusing the same caption for different scenes breaks this assumption.',
          ),
        ],
        example: t(
          'Deneyde bir bilyenin yerini hem resim hem yön adıyla göstereceğiz. Sekiz yerin her birinin ayrı bir adı var.',
          'The experiment describes a marble’s position with a picture and a direction. Each of eight locations has its own name.',
        ),
      },
      {
        name: t('Çiftler', 'Pairs'),
        icon: Waypoints,
        title: t('Hangi iki görünüm yakın?', 'Which views belong together?'),
        copy: [
          t(
            'Bir fotoğrafı ve o sahne için yazılan cümleyi eşleştirebilirsin. Eğitimdeyse her öğrenci kendi örnekleriyle çalışıyor. İkisi de aynı sahneyi ve yakın anlarını tanımayı öğreniyor.',
            'You can pair a photo with its description. During training, each learner works with its own examples. Both learn which moments of a scene go together.',
          ),
          t(
            'Bir JEPA iki görüntüyü, öbürü iki metni karşılaştırır. Aynı sahnenin bağımsız görünümleri kameranın açısı ya da sözcük seçimi gibi rastlantısal ayrıntıları paylaşmayabilir. Tek gözlemin iki kırpımı bu ayrıntıları koruyabilir.',
            'One JEPA compares two images, the other two descriptions. Independent views of a scene can differ in viewpoint or wording. Two crops of one observation can retain such incidental cues.',
          ),
          t(
            'İki ortamda durum çiftleri aynı simetrik π dağılımından gelir ve iki marjinal de p olur. §2.3’te her gözleme bağımsız yan etken eklenir. Aynı sahnenin iki bağımsız görünümü, tek gözlemdeki yan etkeni paylaşan iki bozulmadan ayrılır.',
            'Both modalities draw state pairs from the same symmetric π with both marginals p. Section 2.3 adds independent nuisance variables. Two fresh observations can avoid the shared nuisance left by corrupting one observation twice.',
          ),
        ],
        example: t(
          'Halkada başlangıç konumu eş olasılıklı. İkinci durum yarı yarıya aynı yerde kalır. Sağ ve sol komşuya geçme olasılığı ayrı ayrı dörtte bir.',
          'Start uniformly on a ring. The next state stays put half the time and moves to either neighbour with probability one quarter each.',
        ),
      },
      {
        name: t('JEPA', 'JEPA'),
        icon: Shapes,
        title: t('Tek noktaya yığılma', 'Avoid a single dot'),
        copy: [
          t(
            'Her şeye aynı sayıyı verirsen bütün çiftler yakın görünür. İşe yarayan bir harita için noktaları yaymak gerekir.',
            'Give everything the same number and every pair looks close. A useful map also needs to spread points apart.',
          ),
          t(
            'JPA dersinde gizli bölgenin kodunu tahmin ettin. Buradaki kuramsal JEPA iki kodu doğrudan karşılaştırır ve hepsinin aynı olmasını engeller. Tek çözümün yön dışında belirlenmesi de gerekir.',
            'In JPA you predicted a hidden region’s code. This theoretical JEPA compares two codes directly and prevents them all collapsing. The optimum must also be unique apart from orientation.',
          ),
          t(
            'Özdeşlik tahmincisi kullanılır. Kayıp ve çöküş önleyici terim ortogonal dönüşüm altında değişmez. Önerme 1’de kare uzaklık ve beyazlatma (E[h]=0, E[hhᵀ]=I) altında μₖ>μₖ₊₁ yeterli bir teklik koşuludur. Eyleme koşullu öğrenilen tahminciler bu analizin dışındadır.',
            'The predictor is the identity. Loss and anti-collapse term are orthogonally invariant. With squared distance and whitening (E[h]=0, E[hhᵀ]=I), Proposition 1 gives μₖ>μₖ₊₁ as a sufficient gap for uniqueness up to orientation. Learned action-conditioned predictors lie outside this analysis.',
          ),
        ],
        example: t(
          'Halkadaki iki boyut için μ₁ = μ₂ ≈ 0,854 ve μ₃ = 0,5. İkinci ve üçüncü değer arasındaki boşluk, seçilen iki boyutlu uzayı ayırıyor.',
          'For the ring, μ₁ = μ₂ ≈ 0.854 and μ₃ = 0.5. The gap between the second and third nonconstant eigenvalues isolates the two-dimensional space.',
        ),
      },
      {
        name: t('Hizala', 'Align'),
        icon: Shuffle,
        title: t('Tek ayarla hepsini dene', 'Try one fit everywhere'),
        copy: [
          t(
            'Biri haritasını yan tutmuş olabilir. İki işareti kullanarak haritayı döndür ve kalan altı işaretin de yerine gelip gelmediğine bak.',
            'One person may be holding a map sideways. Use two landmarks to turn the whole map, then check the other six.',
          ),
          t(
            'Aynı geometrinin eksenleri farklı olabilir. Bir kez bulunan dönüşüm her satırda çalışmalı. Bazen ayna yansıması da gerekir. Her nesneyi ayrı ayrı oynatamazsın.',
            'The same geometry can use different axes. One fitted transformation must work for every row. A reflection may be needed. Moving individual objects is not allowed.',
          ),
          t(
            'Birebir gₘ ile her ortamın amacı dünya durumlarına geri taşınır. Ortak amacın tüm global minimumları Qh* biçimindeyse iki kodlayıcı Q₁Q₂ᵀ ile bağlanır. İki boyutta doğrusal bağımsız iki doğru eşleşme, tam uyum varsa bu dönüşümü belirler.',
            'Each injective gₘ pulls its objective back to the same world. If all global minimisers are Qh*, the two encoders are related by Q₁Q₂ᵀ. In two dimensions two linearly independent matched pairs determine the transform under exact alignment.',
          ),
        ],
        example: t(
          'Eğitim sırasında modeller birbirini görmedi. Haritaları üst üste koymak için kullanacağın 1 ve 2 numaralı eşleşmeleri sonradan veriyoruz.',
          'The models never saw each other during training. We supply the matches for states 1 and 2 afterwards, solely to align the maps.',
        ),
      },
    ],
    quiz: {
      lead: '',
      prompt: t('Bir haritayı 90° döndürünce ne korunur?', 'What survives a 90° rotation of one map?'),
      options: [
        t('Her x değeri', 'Every x value'),
        t('Noktalar arası uzaklık', 'Pairwise distances'),
        t('Eksenlerin yönü', 'Axis directions'),
      ],
      icons: [],
      correct: 1,
      why: t(
        'Eksenlere göre sayılar değişir. Noktalar birlikte döndüğü için aralarındaki uzaklık sabit kalır.',
        'Coordinates change. The points rotate together so the distances between them stay fixed.',
      ),
    },
    experiments: [
      ['alignment', t('Hizalama', 'Alignment')],
      ['neighbours', t('Komşular', 'Neighbours')],
      ['controls', t('Kontrol', 'Controls')],
    ],
    papers: [
      {
        year: 2026,
        title: 'Proving and Improving the Platonic Representation Hypothesis with JEPAs',
        authors: 'Randall Balestriero, Yann LeCun · arXiv',
        link: 'https://arxiv.org/abs/2610.39302',
        focus: t('Teorem 1', 'Theorem 1'),
        finding: t(
          '§2.1’de aynı durum çiftleriyle tanımlanan JEPA amaçlarını tek bir dünya temsiline indirgiyorlar. Önerme 1 belirli bir kayıp için yön dışında tekliği, §2.3 bağımsız görünümlerin rolünü açıklıyor.',
          'Section 2.1 reduces separate JEPA objectives to one world representation. Proposition 1 gives uniqueness up to orientation for a specific loss. Section 2.3 studies independent observations.',
        ),
        boundary: t(
          'Ön baskı. Teorem ideal popülasyon çözümleri için. Tüm model ailelerinin ölçekle yakınsadığı yönündeki 2024 iddiası daha geniş.',
          'Preprint. The theorem concerns ideal population optima. The 2024 conjecture about convergence across model families with scale is broader.',
        ),
      },

      {
        year: 2024,
        title: 'Position: The Platonic Representation Hypothesis',
        authors: 'Minyoung Huh, Brian Cheung, Tongzhou Wang, Phillip Isola · ICML',
        link: 'https://proceedings.mlr.press/v235/huh24a.html',
        focus: papers,
        finding: t(
          'Yazarlar görüntü ve metin modellerinin örnekler arasındaki benzerlikleri nasıl sıraladığını karşılaştırıyor. Ölçekle artan bazı uyum örüntülerinden ortak bir dünya temsili hipotezine geçiyorlar.',
          'The authors compare similarity rankings in vision and language models. Patterns of increased alignment with scale motivate a hypothesis about a shared model of the world.',
        ),
        boundary: t(
          'Ortak temsile giden tek bir yol olduğu henüz gösterilmiş değil.',
          'The observed trends leave open whether there is a unique shared representation.',
        ),
      },
      {
        year: 2026,
        title: 'Back into Plato’s Cave: Examining Cross-modal Representational Convergence at Scale',
        authors: 'A. Sophia Koepke, Daniil Zverev, Shiry Ginosar, Alexei A. Efros · arXiv',
        link: 'https://arxiv.org/abs/2604.18572',
        focus: papers,
        finding: t(
          'Ön baskıda veri sayısı ve komşuluk büyüklüğü birlikte değiştiriliyor. Modellerin geniş anlam gruplarını paylaşabildiği, ince ayrıntılardaki uyumun daha zayıf kaldığı bildiriliyor.',
          'This preprint varies sample size and neighbourhood size. It reports broad semantic groupings shared across models with weaker agreement on fine detail.',
        ),
        boundary: t(
          'Sonuç kullanılan modeller, örnekleme ve ölçülere bağlı.',
          'The result depends on models, sampling and metrics.',
        ),
      },
      {
        year: 2019,
        title: 'Similarity of Neural Network Representations Revisited',
        authors: 'Simon Kornblith, Mohammad Norouzi, Honglak Lee, Geoffrey Hinton · ICML',
        link: 'https://proceedings.mlr.press/v97/kornblith19a.html',
        focus: techniques,
        finding: t(
          'Çalışma, ağ katmanlarını karşılaştırmak için CKA’yı inceliyor. Deneydeki doğrusal sürüm aynı örneklerdeki ortak geometriyi ölçüyor.',
          'The paper investigates CKA to compare network layers. The linear variant in our lab measures shared geometry on matched samples.',
        ),
        boundary: t(
          'Tek bir global skor belirli bir nesnenin komşularını açıklamaz.',
          'A single global score can hide a specific item’s neighbours.',
        ),
      },
      {
        year: 2008,
        title: 'Representational similarity analysis – connecting the branches of systems neuroscience',
        authors: 'Nikolaus Kriegeskorte, Marieke Mur, Peter A. Bandettini · Frontiers',
        link: 'https://www.frontiersin.org/journals/systems-neuroscience/articles/10.3389/neuro.06.004.2008/full',
        focus: techniques,
        finding: t(
          'Uyarıcı çiftlerinin farklılıklarını bir matriste düzenleyerek farklı ölçüm biçimlerini karşılaştırmanın yolunu gösteriyor.',
          'Arranging pairwise stimulus differences in a matrix makes it possible to compare different measurement systems.',
        ),
        boundary: t(
          'Uyarıcı seçimi ve uzaklık tanımı sonuca girer.',
          'Stimulus choice and the distance function influence the result.',
        ),
      },
      {
        year: 2021,
        title: 'Learning Transferable Visual Models From Natural Language Supervision',
        authors: 'Alec Radford et al. · ICML',
        link: 'https://proceedings.mlr.press/v139/radford21a.html',
        focus: models,
        finding: t(
          'CLIP, eşleşen metinleri ve görüntüleri karşılaştırmalı eğitimle yan yana getirir.',
          'CLIP uses contrastive training to bring corresponding text and images together.',
        ),
        boundary: t(
          'Bilerek birlikte eğitilen modeller, bağımsız yakınsama sorusunu tek başına yanıtlayamaz.',
          'Joint training alone cannot establish independent convergence.',
        ),
      },
      {
        year: 2023,
        title: 'Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture',
        authors: 'Mahmoud Assran et al. · arXiv',
        link: 'https://arxiv.org/abs/2301.08243',
        focus: models,
        finding: t(
          'I-JEPA, görüntünün bir parçasından diğer bölümlerin temsillerini tahmin etmeyi öğrenir.',
          'I-JEPA learns to predict the representations of regions from another part of the image.',
        ),
        boundary: t(
          'İyi tahmin yapmak, iki farklı modelin aynı geometriyi kullandığını göstermez.',
          'Predictive performance does not establish identical geometry across models.',
        ),
      },
    ],
    glossary: [
      [
        t('Pozitif çift', 'Positive pair'),
        t(
          'Öğrenme amacının birbirine yaklaştırdığı iki gözlem.',
          'Two observations the objective encourages the model to bring closer.',
        ),
      ],
      [
        t('Ortogonal dönüşüm', 'Orthogonal transformation'),
        t(
          'Uzunlukları ve açıları koruyan doğrusal işlem. Döndürme ve yansıma buna dahildir.',
          'A linear map preserving lengths and angles. Rotations and reflections qualify.',
        ),
      ],
      [
        t('Spektral boşluk', 'Spectral gap'),
        t(
          'Seçilen son özdeğer ile sıradaki arasındaki fark.',
          'The separation between the last selected eigenvalue and the next.',
        ),
      ],
      [
        t('Popülasyon minimumu', 'Population minimum'),
        t(
          'Tüm olası çiftler gerçek olasılıklarıyla hesaba katıldığında amacın alabileceği en küçük değer.',
          'The smallest objective value when all pairs are counted with their actual probabilities.',
        ),
      ],

      [
        t('Temsil', 'Representation'),
        t(
          'Bir nesne hakkında hesaplamada kullanılan bilgi. Bir elmanın rengi ve şekli iki özelliğidir.',
          'Information used in a computation. Colour and shape are two features of an apple.',
        ),
      ],
      [
        t('Kodlayıcı', 'Encoder'),
        t(
          'Görüntüyü ya da yazıyı sayılara dönüştüren işlev.',
          'A function that maps an image or text into numbers.',
        ),
      ],
      [
        t('Vektör', 'Vector'),
        t(
          'Sırası önemli bir sayı dizisi. (2, 1) ile (1, 2) farklı noktalardır.',
          'An ordered list of numbers. (2, 1) and (1, 2) are different points.',
        ),
      ],
      [
        t('Öklid uzaklığı', 'Euclidean distance'),
        t('İki nokta arasındaki düz çizginin uzunluğu.', 'The straight-line distance between two points.'),
      ],
      [
        t('Komşuluk', 'Neighbourhood'),
        t('Kendisi hariç bir noktaya en yakın k örnek.', 'The k nearest other samples to a point.'),
      ],
      [
        t('Hizalama', 'Alignment'),
        t(
          'İki temsildeki ilişkilerin seçilen ölçü altında benzeşme derecesi.',
          'How strongly relationships agree under a chosen measure.',
        ),
      ],
      [
        'CKA',
        t(
          'Merkezlenmiş çekirdek hizalaması. Örnekler arasındaki genel benzerlik örüntüsünü karşılaştırır.',
          'Centered kernel alignment. It compares the overall pattern of sample similarities.',
        ),
      ],
      [
        t('Yakınsama', 'Convergence'),
        t(
          'Bir koşul değişirken, örneğin model ölçeği büyürken, temsillerin benzerleşmesi iddiası.',
          'A claim that representations grow closer as a condition such as model scale changes.',
        ),
      ],
      [
        t('Negatif kontrol', 'Negative control'),
        t(
          'Eşleşmeyi kasıtlı bozarak yüksek uyumun rastlantıyla da çıkıp çıkmayacağını sınayan karşılaştırma.',
          'A comparison that deliberately breaks a pairing to see how much agreement can occur without it.',
        ),
      ],
    ],
    related: [
      ['/jpa/?lang=' + t('tr', 'en'), 'JEPA Lab'],
      ['/wfm/' + t('tr', 'en') + '/', t('Dünya modelleri', 'World models')],
      ['/rsi/?lang=' + t('tr', 'en'), 'RSI Lab'],
    ],
    limit: t(
      'Sekiz durumlu matematiksel örnek ve elle kodlanan nesneler kullanılır. Gerçek sinir ağı eğitimi yapılmaz.',
      'The lab uses an eight-state mathematical example and hand-coded objects. It does not train neural networks.',
    ),
  }
}
