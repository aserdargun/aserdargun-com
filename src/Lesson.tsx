import { useState } from 'react'
import {
  ShoppingBasket as Basket,
  Check,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Eye,
  EyeOff,
  Mountain,
  Sailboat,
  Sun,
  TrainFront,
  TreePine,
  Waves,
  X,
} from 'lucide-react'
import { Flow, Next, Pager, media, type TextProps, type Translate } from './ui'

type LessonProps = TextProps & { level: number; setLevel: (n: number) => void }
function Levels({ t, level, setLevel }: LessonProps) {
  return (
    <Pager
      title={t('Anlatım seviyesi', 'Explanation level')}
      active={level}
      onChange={setLevel}
      labels={[t('Başlangıç', 'Beginner'), t('Orta', 'Intermediate'), t('İleri', 'Advanced')]}
    />
  )
}

function scenes(t: Translate) {
  return [
    {
      description: t(
        'Bir trenin ortasını gizlesek, orada ne olduğunu nasıl anlarsın? JEPA da çevredeki ipuçlarından yola çıkarak gizli bölümün özelliklerini tahmin eder.',
        'If we hid the middle of a train, how would you know what was there? JEPA also uses clues in the surroundings to predict features of the hidden region.',
      ),
      alt: t(
        'Taş köprüde kırmızı tren. Gizli karenin iki yanında pencereler aynı hizada.',
        'A red train on a stone bridge. Windows line up on both sides of the square.',
      ),
      names: [t('Vagon', 'Train car'), t('Ağaç', 'Tree'), t('Bulut', 'Cloud')],
      icons: [TrainFront, TreePine, Cloud],
      answer: 0,
      clue: t(
        'Kırmızı şerit ve pencereler iki yanda da sürüyor. İçeride kaç yolcu olduğunu ise bu ipuçları söylemez.',
        'The red stripe and windows continue on both sides. They cannot tell you the passenger count.',
      ),
    },
    {
      description: t(
        'Teknenin üstündeki şekli izle. Gizli karenin iki yanındaki çizgiler aynı noktaya yaklaşıyor. Şeklin nasıl devam ettiğini kestirebilir misin?',
        'Look above the boat. The lines on either side of the square converge. How does this shape continue?',
      ),
      alt: t(
        'Denizde tekne. Direkten uzanan açık renkli üçgenin bir parçası gizli.',
        'A boat at sea. Part of a pale triangle extending from the mast is hidden.',
      ),
      names: [t('Dalga', 'Wave'), t('Güneş', 'Sun'), t('Yelken', 'Sail')],
      icons: [Waves, Sun, Sailboat],
      answer: 2,
      clue: t(
        'Kumaşın iki kenarı ve direk yelkeni ele veriyor. Kumaşın her kırışığını bilmek gerekmiyor.',
        'The fabric edges and mast give away the sail. You can infer that without knowing every wrinkle.',
      ),
    },
    {
      description: t(
        'Balonun altından sarkan ipleri takip et. Nesnelerin birbirine nasıl bağlandığını bilmek, kapalı bölgeyi tahmin etmene yardım ediyor mu?',
        'Follow the cables hanging from the balloon. Can knowing how objects connect help you infer what is hidden?',
      ),
      alt: t(
        'Kapadokya vadisinde sıcak hava balonu. Aşağı uzanan iplerin uçları gizlenmiş.',
        'A hot air balloon over Cappadocia. The ends of its suspension cables are hidden.',
      ),
      names: [t('Dağ', 'Mountain'), t('Sepet', 'Basket'), t('Ağaç', 'Tree')],
      icons: [Mountain, Basket, TreePine],
      answer: 1,
      clue: t(
        'İpler sepetin yerini gösteriyor. Sepetin rengi ile yolcuların sayısı hâlâ belirsiz.',
        'The cables locate the basket. Its colour and the passenger count are hard to infer.',
      ),
    },
  ]
}

export function Explore(props: LessonProps) {
  const { t, level } = props
  const [scene, change] = useState(0)
  const [answer, choose] = useState<number | null>(null)
  const [shown, show] = useState(false)
  const item = scenes(t)[scene]
  function move(delta: number) {
    change((scene + delta + 3) % 3)
    choose(null)
    show(false)
  }
  const msg =
    answer === null
      ? ''
      : answer === item.answer
        ? t('Doğru.', 'Correct.')
        : t('İpucuna bakalım.', 'Take another look.')
  return (
    <>
      <section className="hero">
        <div className="intro">
          <h1>
            {t('Görünmeyeni', 'Predict the')}
            <em>{t('tahmin et.', 'hidden part.')}</em>
          </h1>
          <p>{item.description}</p>
        </div>
        <div className="stage">
          <div className="picture">
            <img
              src={media[scene]}
              alt={shown ? item.names[item.answer] + '. ' + item.clue : item.alt}
              fetchPriority="high"
            />
            {!shown && (
              <span aria-hidden="true" className={`patch scene-${scene}`}>
                <b>?</b>
              </span>
            )}
          </div>
          <div className="imageTools">
            <button
              className="eye"
              onClick={() => {
                show(!shown)
                choose(null)
              }}
            >
              {shown ? <EyeOff /> : <Eye />}
              {shown ? t('Maskeyi geri koy', 'Restore mask') : t('Maskeyi kaldır', 'Remove mask')}
            </button>
            <div className="arrows">
              <button onClick={() => move(-1)} aria-label={t('Önceki görsel', 'Previous image')}>
                <ChevronLeft />
              </button>
              <span aria-live="polite">{scene + 1} / 3</span>
              <button onClick={() => move(1)} aria-label={t('Sonraki görsel', 'Next image')}>
                <ChevronRight />
              </button>
            </div>
          </div>
          <div className="feedback" role="status">
            {shown && (
              <p>
                <strong>
                  {msg} {item.names[item.answer]}.
                </strong>{' '}
                {item.clue}
              </p>
            )}
          </div>
        </div>
        <div className="question">
          <h2>{t('Gizli bölgede ne var?', 'What is hidden?')}</h2>
          <div className="choices">
            {item.names.map((name, i) => {
              const Icon = item.icons[i]
              return (
                <button
                  key={i}
                  onClick={() => {
                    choose(i)
                    show(true)
                  }}
                  aria-pressed={answer === i}
                  className={shown && i === item.answer ? 'correct' : answer === i ? 'wrong' : ''}
                >
                  <Icon />
                  {name}
                  {shown && i === item.answer ? <Check /> : answer === i && <X />}
                </button>
              )
            })}
          </div>
        </div>
      </section>
      <section className="definition">
        <div className="sectionTitle">
          <h2>{t('JEPA nedir?', 'What is JEPA?')}</h2>
          <Levels {...props} />
        </div>
        <div className="lessonRow">
          <article aria-live="polite">
            <p>
              {level === 0 ? (
                <>
                  {t('JEPA, açılımıyla ', 'JEPA stands for ')}
                  <strong>Joint Embedding Predictive Architecture</strong>
                  {t(
                    ', çevredeki ipuçlarından bir parçanın özelliklerini tahmin etmeyi öğrenen bir yaklaşımdır. Bu oyunda nesnenin adını sen seçiyorsun. Modelin tahmin ettiği şey, özellikleri özetleyen bir sayı dizisidir.',
                    '. It learns to predict the features of one part from the surrounding clues. In this quiz you pick an object name. The model predicts a list of numbers that summarises features.',
                  )}
                </>
              ) : level === 1 ? (
                t(
                  'Bir kodlayıcı, gördüğü bölümü sayılarla özetler. Bu özete temsil denir. I-JEPA’da tahminci, görünen kısmın temsilini ve gizli bölgenin konumunu kullanır. Öğrenme sinyali, tahmini tam görüntüden çıkarılan hedef temsille karşılaştırınca doğar.',
                  'An encoder summarises the visible part as numbers, called an embedding. In I-JEPA the predictor uses this embedding and the position of a hidden region. The learning signal comes from comparing its prediction with a target derived from the full image.',
                )
              ) : (
                t(
                  'I-JEPA için ẑᵧ = g(fθ(x), pᵧ). Hedef, tam görüntüyü işleyen fξ kodlayıcısından y konumlarında alınır. Makaledeki karesel L₂ kaybı tahminciyi ve bağlam kodlayıcısını günceller. Hedef kolunda gradyan durur. ξ, θ’nın üstel hareketli ortalamasını izler.',
                  'In I-JEPA, ẑᵧ = g(fθ(x), pᵧ). The target comes from positions y of fξ applied to the full image. The paper’s squared L₂ loss updates the predictor and context encoder. Gradients stop at the target branch. ξ follows an exponential moving average of θ.',
                )
              )}
            </p>
          </article>
          <Flow t={t} scene={scene} />
        </div>
        <div className="continue">
          <Next href="#guide">{t('Nasıl çalışır?', 'How it works')}</Next>
          <a href="#image">{t('Deneylere geç', 'Try the experiments')}</a>
        </div>
        <p className="note">
          {t(
            'Üç görsel bu alıştırma için üretildi. Maske kalktığında özgün görseli görürsün. Bu alıştırmada model çalışmaz.',
            'The three images were generated for this exercise. Removing the mask reveals the original image. No model runs in this quiz.',
          )}
        </p>
      </section>
    </>
  )
}

export function Guide(props: LessonProps) {
  const { t, level } = props
  const [index, setIndex] = useState(0)
  const [guess, choose] = useState<number | null>(null)
  const steps = [
    [
      t('Bağlam', 'Context'),
      t('Pencereleri takip et', 'Follow the windows'),
      t(
        'Trenin ortasındaki bir bölgeyi kapat. Kalan pencereler, raylar ve renkler elindeki ipuçlarıdır. Bunlara bağlam diyoruz.',
        'Cover the middle of the train. The remaining windows, tracks and colours are clues. Together they form the context.',
      ),
      t(
        'I-JEPA birden fazla hedef blok seçer ve bunları bağlamdan çıkarır. Yeterince büyük bir alanı gizlemek, yakın pikselleri kopyalamayı zorlaştırır.',
        'I-JEPA picks several target blocks and removes them from context. Large enough masks make copying adjacent pixels less useful.',
      ),
      t(
        'Bağlam yama kümesi X ile hedef blok Yᵢ kesişmez. Hedef konumlarını saklamak gerekmez. Tahminci bu konumları ayrı belirteçlerden okur.',
        'Context patches X and target block Yᵢ are disjoint. Target coordinates can remain known. The predictor receives positional tokens.',
      ),
    ],
    [
      t('Temsil', 'Embedding'),
      t('Bir görüntüyü özetle', 'Summarise an image'),
      t(
        'Bir arkadaşına fotoğrafı telefonda tarif ettiğini düşün. Pencerelerin düzenini anlatabilirsin. Her yansımanın yerini tek tek söylemene gerek kalmaz. Model de öğrendiği ipuçlarını sayılara dönüştürür.',
        'Imagine describing the photo over the phone. You might describe the row of windows and leave out individual reflections. A model encodes the clues it learns into numbers.',
      ),
      t(
        'Bağlam kodlayıcısı yalnızca açık yamaları görür. Hedef kodlayıcısı eğitim sırasında tam görüntüye bakar. İkinci kolun ürettiği özetten yalnızca gizli konumlar seçilir.',
        'Only visible patches enter the context encoder. During training a target encoder sees the entire image. We select only the hidden positions from its output.',
      ),
      t(
        'zₓ = fθ(X), zᵧ = stopgrad(fξ(I)[Y]). Her konum için çok boyutlu bir vektör vardır. Tek bir koordinatı “vagon” diye okumak genellikle mümkün olmaz.',
        'zₓ = fθ(X), zᵧ = stopgrad(fξ(I)[Y]). Each position has a multidimensional vector. An individual coordinate rarely translates directly to “train car”.',
      ),
    ],
    [
      t('Tahmin', 'Prediction'),
      t('Boşluğa ne uyar?', 'What fits the gap?'),
      t(
        'Pencerelerin aynı aralıkla devam edeceğini düşünebilirsin. Model de boşluğa uyan bir özet üretir. Pek çok farklı vagon benzer özellikler taşıyabilir.',
        'You might expect equally spaced windows to continue. The model predicts a summary for the gap. Many different carriages can share similar features.',
      ),
      t(
        'Tahminciye bağlam ile hedefin nerede olduğu verilir. Tahminci hedefin sayı dizisini üretir. Bu amaç için bir görüntü çözücüsüne ihtiyaç yoktur.',
        'The predictor receives context and the requested location. It estimates the target vector. This objective needs no image decoder.',
      ),
      t(
        'ẑᵧ = gφ(zₓ, pᵧ). Görüntüde pᵧ konumu belirtir. Eyleme koşullu bir dünya modelinde tahmin ayrıca aday eyleme bağlı olabilir.',
        'ẑᵧ = gφ(zₓ, pᵧ). For an image pᵧ specifies the position. An action-conditioned world model may also use a candidate action.',
      ),
    ],
    [
      t('Hata', 'Error'),
      t('Farktan öğren', 'Learn from the difference'),
      t(
        'Gerçek bölgeye bakıp tahminini kontrol edersin. Model de iki sayı dizisinin farkını ölçer. Çok sayıda örnekte bu farkı azaltmaya çalışır.',
        'You can uncover the region and check your guess. The model measures how far apart the two lists of numbers are, then tries to shrink that gap across many examples.',
      ),
      t(
        'Her girdiye aynı özeti vermek de hatayı düşürebilir. Bu soruna temsil çökmesi denir. Bu yüzden yeni örnekleri ayırt etme becerisini ayrıca sınamak gerekir.',
        'Giving every input the same summary could also reduce error. This is representation collapse. We must separately test whether new examples remain distinguishable.',
      ),
      t(
        'Makaledeki tek yama için L = ‖ẑᵧ − zᵧ‖²₂. Hedef parametreleri ξ ← mξ + (1−m)θ ile yavaşça değişir. Bu tüm JEPA ailesi için zorunlu bir kural değildir. LeJEPA dağılıma bir düzenleme terimi ekler.',
        'The paper uses L = ‖ẑᵧ − zᵧ‖²₂ for one patch. Target parameters move slowly via ξ ← mξ + (1−m)θ. Other variants can differ. LeJEPA adds a distributional regulariser.',
      ),
    ],
  ]
  const step = steps[index]
  return (
    <>
      <div className="sectionTitle">
        <h1>{t('Nasıl çalışır?', 'How it works')}</h1>
        <Levels {...props} />
      </div>
      <div className="rail" role="group" aria-label={t('I-JEPA adımları', 'I-JEPA steps')}>
        {steps.map(([name], i) => (
          <button key={i} aria-pressed={i === index} onClick={() => setIndex(i)}>
            {i + 1}. {name}
          </button>
        ))}
      </div>
      <div className="two guide">
        <div aria-live="polite">
          <h2>{step[1]}</h2>
          <p>{step[2]}</p>
          {level > 0 && <p>{step[3]}</p>}
          {level > 1 && <p>{step[4]}</p>}
          {index < 3 ? (
            <button className="primary" onClick={() => setIndex((i) => i + 1)}>
              {steps[index + 1][0]}
              <ChevronRight />
            </button>
          ) : (
            <Next href="#image">{t('Görüntü deneyini aç', 'Try the image lab')}</Next>
          )}
        </div>
        <div>
          <Flow active={index} t={t} />
          <p className="note">
            {t(
              'I-JEPA için basitleştirilmiş şema. Çubuklar temsili değerlerdir.',
              'Simplified I-JEPA diagram. Bars are illustrative.',
            )}
          </p>
          {index === 3 && <p className="math">‖[0.7, 0.3] − [0.5, 0.9]‖²₂ = 0.2² + 0.6² = 0.40</p>}
        </div>
      </div>
      <div className="quiz">
        <h3>
          {t('I-JEPA eğitim sırasında neyi karşılaştırır?', 'What does I-JEPA compare during training?')}
        </h3>
        <div className="choices">
          {[
            t('İki nesne adını', 'Two object names'),
            t('Tahmin ve hedef temsillerini', 'Predicted and target embeddings'),
            t('İki görüntüdeki tüm pikselleri', 'Every pixel in two images'),
          ].map((s, i) => (
            <button
              key={i}
              aria-pressed={guess === i}
              className={guess === i ? (i === 1 ? 'correct' : 'wrong') : ''}
              onClick={() => choose(i)}
            >
              {s}
            </button>
          ))}
        </div>
        <p role="status">
          {guess != null &&
            [
              t(
                'Nesne etiketlerine gerek yok. Hedefi ikinci kodlayıcı üretir.',
                'No object labels are needed. The other encoder supplies the target.',
              ),
              t(
                'Doğru. Her iki taraf da aynı türde özellik dizisi üretir.',
                'Correct. Both sides produce comparable feature vectors.',
              ),
              t(
                'Piksel hatası bir görüntü tamamlama görevine uygun olabilir. I-JEPA farkı özellikler üzerinden ölçer.',
                'Pixel loss can be useful for inpainting. I-JEPA measures the difference between features.',
              ),
            ][guess]}
        </p>
      </div>
      <div className="continue">
        <Next href="#image">{t('Deneyler', 'Experiments')}</Next>
        <a href="#papers">{t('I-JEPA makalesini bul', 'Find the I-JEPA paper')}</a>
      </div>
    </>
  )
}
