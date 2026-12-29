// First public year. The linked record gives the full author list and revisions.
export const topics = [
  ['Temeller', 'Foundations'],
  ['Görüntü', 'Image'],
  ['Video', 'Video'],
  ['Planlama', 'Planning'],
  ['Ses', 'Audio'],
  ['Dil', 'Language'],
  ['Değerlendirme', 'Evaluation'],
]

export type Paper = {
  year: number
  name: string
  title: string
  authors: string
  id: string
  tags: number[]
  summary: [string, string]
  code?: string
  demo?: string
  type?: [string, string]
}
const repo = 'https://github.com/facebookresearch/'
export const papers: Paper[] = [
  {
    year: 2022,
    name: 'JEPA',
    title: 'A Path Towards Autonomous Machine Intelligence',
    authors: 'Yann LeCun',
    id: 'https://openreview.net/pdf?id=BZ5a1r-kVsf',
    tags: [0, 3],
    type: ['Görüş makalesi', 'Position paper'],
    summary: [
      'Bir sistemi gözlediğimizde hangi ayrıntıları tahmin etmek işimize yarar? LeCun, dünyanın farklı soyutlama düzeylerinde modellenmesini ve olası eylemlerin sonuçlarını karşılaştırmayı öneriyor. Bu metin araştırma programını tanımlıyor. Başarı ölçümü için sonraki çalışmalara bak.',
      'Which details of a scene are worth predicting? LeCun proposes models at different levels of abstraction that can compare possible consequences. The paper lays out a research programme. The subsequent papers report experiments.',
    ],
  },
  {
    year: 2023,
    name: 'I-JEPA',
    title: 'Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture',
    authors:
      'Mahmoud Assran, Quentin Duval, Ishan Misra, Piotr Bojanowski, Pascal Vincent, Michael Rabbat, Yann LeCun, Nicolas Ballas',
    id: '2301.08243',
    tags: [1, 0],
    code: repo + 'ijepa',
    type: ['CVPR 2023', 'CVPR 2023'],
    summary: [
      'Bir fotoğrafın görünen yamalarından birkaç büyük gizli bölgenin temsili tahmin edilir. Yazarlar maske ölçeğinin ve ipuçlarının görüntüye yayılmasının önemini sınadı. Makalede tek yamadaki hata karesel L₂ ile yazılır. Resmî eğitim kodunun src/train.py dosyasında smooth_l1_loss kullanılır.',
      'Visible patches of one image predict the embeddings of several large hidden blocks. The authors test mask scale and how widely context is spread. The paper writes a squared L₂ term per patch. The released src/train.py uses smooth_l1_loss.',
    ],
  },
  {
    year: 2024,
    name: 'V-JEPA',
    title: 'Revisiting Feature Prediction for Learning Visual Representations from Video',
    authors:
      'Adrien Bardes, Quentin Garrido, Jean Ponce, Xinlei Chen, Michael Rabbat, Yann LeCun, Mahmoud Assran, Nicolas Ballas',
    id: '2404.08471',
    tags: [2, 0],
    code: repo + 'jepa',
    summary: [
      'Bir video içindeki yer ve zaman blokları gizleniyor. Öğrenilen özelliklerin hem hareket hem görünüm gerektiren görevlerde ne kadar işe yaradığı ölçülüyor. İki yandaki karelerden boşluk doldurmak, yalnız geçmişten geleceği kestirmekten daha fazla ipucu verebilir.',
      'The training task hides blocks in space and time. The work measures usefulness for motion and appearance tasks. Filling a gap with frames on both sides can offer more clues than forecasting from the past alone.',
    ],
  },
  {
    year: 2025,
    name: 'V-JEPA 2',
    title: 'V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning',
    authors:
      'Mido Assran, Adrien Bardes, David Fan, Quentin Garrido, …, Yann LeCun, Michael Rabbat, Nicolas Ballas',
    id: '2506.09985',
    tags: [2, 3],
    code: repo + 'vjepa2',
    demo: repo + 'vjepa2/blob/main/notebooks/energy_landscape_example.ipynb',
    summary: [
      'İlk aşamada bir milyon saatten fazla internet videosu içeren bir veri kümesi kullanıldı. V-JEPA 2-AC için DROID’den 62 saatin altında robot videosuyla ek eğitim yapıldı. Yeni ortamlarda uzanma, kavrama ve taşıma denendi. Sonuçlar incelenen görev ve düzeneklerle sınırlı.',
      'The first stage uses a dataset with over a million hours of internet video. V-JEPA 2-AC then trains on under 62 hours of DROID robot video. The authors tested reaching, grasping and moving objects in new settings. Results are specific to the tasks and setups tested.',
    ],
  },
  {
    year: 2025,
    name: 'Audio-JEPA',
    title: 'Audio-JEPA: Joint-Embedding Predictive Architecture for Audio Representation Learning',
    authors: 'Ludovic Tuncay, Etienne Labbé, Emmanouil Benetos, Thomas Pellegrini',
    id: '2507.02915',
    tags: [4],
    summary: [
      'Sesin zaman ve frekansa göre dağılımını gösteren spektrogram üzerinde yamalar gizlenir. Çalışma, öğrenilen temsilleri konuşma ve çevre sesi gibi görevlerde sınar. Görüntüdeki bir pencerenin yerini burada bir zaman ve frekans aralığı alır.',
      'Here a patch is a time and frequency range on a spectrogram. The model estimates hidden patch features. The authors evaluate how the embeddings transfer to tasks such as speech and environmental sound recognition.',
    ],
  },
  {
    year: 2025,
    name: 'LeJEPA',
    title: 'LeJEPA: Provable and Scalable Self-Supervised Learning Without the Heuristics',
    authors: 'Randall Balestriero, Yann LeCun',
    id: '2511.08544',
    tags: [0],
    code: 'https://github.com/galilai-group/lejepa',
    summary: [
      'Her görüntüye aynı özeti vermek hatayı azaltabilir. LeJEPA bu çökme riskine karşı temsillerin dağılımını düzenleyen SIGReg yöntemini inceler. Öğretmen ağı ve gradyan durdurma olmadan eğitim için alternatif sunar.',
      'Giving every image the same summary can minimise error. LeJEPA studies SIGReg, which shapes the distribution of embeddings to resist this collapse. It provides a training route without a teacher network or stop-gradient.',
    ],
  },
  {
    year: 2025,
    name: 'VL-JEPA',
    title: 'VL-JEPA: Joint Embedding Predictive Architecture for Vision-language',
    authors:
      'Delong Chen, Mustafa Shukor, Theo Moutakanni, Willy Chung, Jade Yu, Tejaswi Kasarla, Yejin Bang, Allen Bolourchi, Yann LeCun, Pascale Fung',
    id: '2512.10942',
    tags: [5, 2],
    summary: [
      'Aynı sahne farklı cümlelerle tarif edilebilir. Bu yaklaşım hedef metnin anlamını kodlayan bir vektörü tahmin eder. Okunabilir sözcükler gerektiğinde ayrı bir çözücü çalışır. Çalışma video arama ve görsel soru yanıtlamayı da ele alır.',
      'Several captions can describe the same scene. This approach predicts an embedding of a target text. A separate decoder can produce words when required. The paper also evaluates retrieval and visual questions.',
    ],
  },
  {
    year: 2026,
    name: 'LeWorldModel',
    title: 'LeWorldModel: Stable End-to-End Joint-Embedding Predictive Architecture from Pixels',
    authors: 'Lucas Maes, Quentin Le Lidec, Damien Scieur, Yann LeCun, Randall Balestriero',
    id: '2603.19312',
    tags: [3, 0],
    summary: [
      'Bir sonraki temsilin tahminini dağılımı düzenleyen bir terimle birleştiriyor. Yazarlar piksel girdisinden başlayarak küçük bir dünya modelini uçtan uca eğitip iki ve üç boyutlu kontrol görevlerinde planlamayı sınadı.',
      'A next-embedding loss is paired with a distributional regulariser. The authors train a compact world model end to end from pixels and test planning in 2D and 3D control tasks.',
    ],
  },
  {
    year: 2026,
    name: 'V-JEPA 2.1',
    title: 'V-JEPA 2.1: Unlocking Dense Features in Video Self-Supervised Learning',
    authors:
      'Lorenzo Mur-Labadia, Matthew Muckley, Amir Bar, Mido Assran, Koustuv Sinha, Mike Rabbat, Yann LeCun, Nicolas Ballas, Adrien Bardes',
    id: '2603.14482',
    tags: [2, 1],
    code: repo + 'vjepa2',
    summary: [
      'Sahnenin içinde bir nesnenin tam yerini korumak için görünen ve gizlenen konumlardan, ayrıca ara katmanlardan öğrenme sinyali alınıyor. Görüntü ve video birlikte kullanılıyor. Amaç, sahnenin genelini ve yerel ayrıntıyı aynı anda taşıyan temsiller.',
      'Both visible and masked locations, as well as intermediate layers, supply learning signals. Joint image and video training aims to retain precise local features alongside a global summary of the scene.',
    ],
  },
  {
    year: 2026,
    name: 'IntPhys2 / MVP',
    title: 'How Do Video Foundation Models Encode Intuitive Physics? Probing Across Pretraining Paradigms',
    authors:
      'Samuele Punzo, Niccolò Caselli, Ippokratis Pantelidis, Francesco Massafra, Salvatore Lo Sardo, Mohammadreza Salehi',
    id: '2606.09646',
    tags: [6, 2],
    type: ['NeurIPS 2026 atölye çalışması', 'NeurIPS 2026 workshop'],
    summary: [
      'V-JEPA, VideoMAE ve LTX-Video temsilleri dondurulup üzerlerinde küçük okuyucular eğitiliyor. Zamana dikkat eden okuyucuyla MVP’de V-JEPA, IntPhys2’de VideoMAE öne çıkıyor. Veri kümesi ve okuma yöntemi, hangi bilginin ölçülebildiğini değiştiriyor.',
      'The study fits probes to frozen V-JEPA, VideoMAE and LTX-Video features. With temporal attentive probes, V-JEPA leads on MVP and VideoMAE on IntPhys2. The test and the way information is read out both matter.',
    ],
  },
  {
    year: 2026,
    name: 'La-JEPA',
    title: 'La-JEPA: Compact Robot Policies with Latent World Modeling',
    authors:
      'Mateo Clémente, George Z. Xue, Amin Abyaneh, Liheng Ma, Rui Heng Yang, Tongtong Cao, Zhanguang Zhang, Yingxue Zhang',
    id: '2611.08156',
    tags: [3],
    type: ['Ön baskı · Kasım', 'Preprint · November'],
    summary: [
      'Eğitimde V-JEPA 2.1 uzayında gelecekteki özellikler ve eylemler birlikte tahmin edilir. Kullanım sırasında yalnız eylem üretilir. RoboTwin ve LIBERO-Plus deneyleri, geleceği tahmin etmenin eğitimdeki rolünü inceler.',
      'Training predicts future features in V-JEPA 2.1 space alongside actions. At inference the policy produces actions only. RoboTwin and LIBERO-Plus experiments investigate how forecasting during training affects a policy.',
    ],
  },
  {
    year: 2026,
    name: 'A²-JEPA',
    title: 'A²-JEPA: From Continuation to Consequences, Learning Action Dynamics in JEPA World Models',
    authors: 'Jin Li, Yijun Shen, Mingxi Huang, Boyao Yang, Jingheng Ma, Zhiwei Yu, Sen Cui, Changshui Zhang',
    id: '2612.28528',
    tags: [3, 6],
    type: ['Ön baskı · 17 Aralık', 'Preprint · 17 December'],
    summary: [
      'Model, uzman hareketini izlemenin yanında farklı bir hareketin sonucunu öğrenebiliyor mu? Yazarlar veri toplarken eylemi çeşitlendirip yapılan eylemi geriye doğru çıkarmayı öğretiyor. Yedi Meta-World görevindeki simülasyon sonuçlarının başka ortamlara aktarımı açık bir soru.',
      'Can a model learn what a different action would do? The authors vary actions during data collection and train the model to infer the executed action. Whether the results from seven Meta-World simulation tasks transfer to other settings is open.',
    ],
  },
]
export const url = (p: Paper) => (p.id.startsWith('https:') ? p.id : 'https://arxiv.org/abs/' + p.id)
export function normal(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replaceAll('ı', 'i')
    .replaceAll('²', '2')
    .replace(/[^a-z0-9]/g, '')
}
export function findPapers(query: string, tag: number) {
  const key = normal(query)
  return papers.filter(
    (p) =>
      (tag === -1 || p.tags.includes(tag)) &&
      normal(
        [p.name, p.title, p.year, p.authors, p.id, ...p.summary, ...p.tags.flatMap((n) => topics[n])].join(
          ' ',
        ),
      ).includes(key),
  )
}
