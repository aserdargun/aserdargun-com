import { useState } from 'react'
import { ChevronDown, Minus, Plus, UserRound } from 'lucide-react'
import { External, More, Next, SearchBox, type TextProps } from './ui'
import { findPapers, normal, papers, topics, url } from './sources'

function Cite({ name }: { name: string }) {
  const paper = papers.find((p) => p.name === name)!
  return <External href={url(paper)}>{name}</External>
}

function Library({ t }: TextProps) {
  const [filter, setFilter] = useState('')
  const [topic, setTopic] = useState(-1)
  const [open, setOpen] = useState('JEPA')
  const results = findPapers(filter, topic)
  return (
    <>
      <div className="filters">
        <SearchBox
          value={filter}
          onChange={setFilter}
          label={t('Makale veya araştırmacı ara', 'Search papers or researchers')}
        />
        <label className="select">
          <select
            aria-label={t('Konu', 'Topic')}
            value={topic}
            onChange={(e) => setTopic(Number(e.target.value))}
          >
            <option value={-1}>{t('Tüm konular', 'All topics')}</option>
            {topics.map(([tr, en], i) => (
              <option value={i} key={i}>
                {t(tr, en)}
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
      </div>
      <p className="sr" role="status">
        {results.length} {t('yayın', 'papers')}
      </p>
      {!results.length && (
        <div className="empty">
          <p>{t('Bu aramada yayın bulunamadı.', 'No matching papers.')}</p>
          <button
            className="outline"
            onClick={() => {
              setFilter('')
              setTopic(-1)
            }}
          >
            {t('Filtreleri temizle', 'Clear filters')}
          </button>
        </div>
      )}
      {results.map((p) => {
        const expanded = open === p.name
        return (
          <article className="paper" key={p.id}>
            <h2>
              <button onClick={() => setOpen(expanded ? '' : p.name)} aria-expanded={expanded}>
                <span className="year">{p.year}</span>
                <span className="paperName">{p.name}</span>
                <span className="topics">{p.tags.map((i) => t(topics[i][0], topics[i][1])).join(' · ')}</span>
                <span className="paperTitle" lang="en">
                  {p.title}
                </span>
                {expanded ? <Minus /> : <Plus />}
              </button>
            </h2>
            {expanded && (
              <div className="paperText">
                <p>{t(...p.summary)}</p>
                <span className="note">{p.type ? t(...p.type) : t('arXiv kaydı', 'arXiv record')}</span>
                <div className="sourceLine">
                  <strong>
                    <UserRound />
                    {p.authors}
                  </strong>
                  <External href={url(p)}>{t('Makaleyi aç', 'Read paper')}</External>
                  {p.code && <External href={p.code}>{t('Kaynak kod', 'Source code')}</External>}
                  {p.id === '2301.08243' && (
                    <External href="https://github.com/facebookresearch/ijepa/blob/main/src/train.py#L283-L286">
                      {t('Kayıp fonksiyonu', 'Loss function')}
                    </External>
                  )}
                  {p.demo && <External href={p.demo}>{t('Örnek defter', 'Notebook')}</External>}
                </div>
              </div>
            )}
          </article>
        )
      })}
      <p className="note">
        {t(
          'Seçki ilk paylaşım yılına göre sıralıdır. Başlıklar kaynak dilindedir. arXiv bir ön baskı arşividir. Hakemlik ve güncel yazar listesi için yayın kaydını incele.',
          'Selected works are ordered by first public year. Titles are in the original language. arXiv hosts preprints. See the linked record for publication status and the latest author list.',
        )}
      </p>
    </>
  )
}

function Today({ t }: TextProps) {
  const rows = [
    [
      t('Görüntüden videoya', 'From stills to video'),
      t(
        'Bir nesnenin kaybolup tekrar görünmesini anlamak için hem yer hem zaman gerekir. I-JEPA görüntüdeki boşluklarla, V-JEPA video bloklarıyla çalışır. V-JEPA 2.1 görünür konumları ve ara katmanları da eğitimde kullanarak yerel ayrıntıyı korumayı amaçlar.',
        'Tracking an object through an occlusion takes space and time. I-JEPA works with gaps in an image and V-JEPA with video blocks. V-JEPA 2.1 also trains on visible positions and intermediate layers to retain local detail.',
      ),
      ['I-JEPA', 'V-JEPA', 'V-JEPA 2.1'],
    ],
    [
      t('Bir robot neyi deneyebilir?', 'What could a robot try?'),
      t(
        'V-JEPA 2-AC, robot kayıtlarından ek eğitim aldıktan sonra hareket seçeneklerinin sonucu ile hedefin temsilini karşılaştırabiliyor. “Sıfır örnek” ifadesi yeni ortam için görev eğitimi gerekmemesini anlatıyor. Önceden robot verisi kullanıldı.',
        'After training on robot recordings, V-JEPA 2-AC can compare predicted action outcomes with a goal embedding. Here zero-shot refers to the new setting. The model has already seen robot data.',
      ),
      ['V-JEPA 2', 'LeWorldModel'],
    ],
    [
      t('2026 sonunda açık soru', 'An open question in late 2026'),
      t(
        'Aynı durumda farklı bir hareket seçseydik ne olurdu? Kasım ve aralık ön baskıları, eğitimde geleceği tahmin etmenin ve farklı eylemleri gözlemenin robot kararlarına etkisini araştırıyor. Bir simülasyondaki kazanım gerçek dünyada güvenilirlik garantisi vermez.',
        'What would have happened after a different action in the same situation? November and December preprints explore how prediction during training and action diversity affect robot policies. Simulation results alone cannot establish real-world reliability.',
      ),
      ['La-JEPA', 'A²-JEPA'],
    ],
    [
      t('Fizik bilgisi nasıl sınanıyor?', 'How do we test physical understanding?'),
      t(
        'Bir nesne engelin arkasına geçince varlığını sürdürür mü? Video temsillerinden böyle soruların yanıtını çıkarabilmek kullanılan test, katman ve okuyucuya göre değişiyor. Tek bir skor genel fizik anlayışını kanıtlamaz.',
        'Does an object still exist behind a screen? Recovering this kind of information from video depends on the benchmark, layer and readout. A single score cannot establish general physical understanding.',
      ),
      ['IntPhys2 / MVP'],
    ],
    [
      t('Görüntünün ötesi', 'Beyond vision'),
      t(
        'Sesin belirli bir zaman aralığı veya bir cümlenin anlamı da tahmin hedefi olabilir. LeJEPA ise farklı örneklerin birbirinden ayırt edilebilmesi için temsil dağılımını inceler.',
        'A region of a spectrogram or the meaning of a sentence can also serve as a target. LeJEPA investigates how the distribution of embeddings can help keep examples distinguishable.',
      ),
      ['Audio-JEPA', 'VL-JEPA', 'LeJEPA'],
    ],
  ] as const
  return (
    <>
      <h2>{t('JEPA bugün nerede?', 'Where does JEPA stand?')}</h2>
      <p className="lead">
        {t(
          'JEPA bir mimari ailesi. Görüntü ve video için indirilebilir modeller var. Robot planlaması, ses ve dilde aynı fikrin hangi koşullarda işe yaradığı araştırılıyor.',
          'JEPA is a family of architectures. Image and video models are available to download. Researchers are testing when the same idea works in robot planning, audio and language.',
        )}
      </p>
      {rows.map(([title, body, names]) => (
        <section key={title} className="editorial">
          <h3>{title}</h3>
          <div>
            <p>{body}</p>
            <div className="cites">
              {names.map((name) => (
                <Cite key={name} name={name} />
              ))}
            </div>
          </div>
        </section>
      ))}
      <div className="continue">
        <Next href="#papers">{t('Makalelere git', 'Browse papers')}</Next>
        <External href="https://github.com/facebookresearch/vjepa2/blob/main/notebooks/vjepa2_demo.ipynb">
          {t('Resmî V-JEPA 2 örnek defteri', 'Official V-JEPA 2 notebook')}
        </External>
      </div>
    </>
  )
}

function People({ t }: TextProps) {
  const people = [
    [
      'Yann LeCun',
      t(
        '2022’de ortak temsil uzayında tahmini, hiyerarşik dünya modelleri ve planlamayla ilişkilendiren çerçeveyi yazdı. Sonraki çalışmaların çoğunda ortak yazar.',
        'His 2022 proposal links joint-embedding prediction to hierarchical world models and planning. He co-authored many of the later papers.',
      ),
      'JEPA',
    ],
    [
      'Mahmoud (Mido) Assran',
      t(
        'I-JEPA ve V-JEPA 2’nin ilk yazarı. Görüntüde büyük hedef bloklardan video ve eyleme koşullu modellemeye uzanan çalışmalarda yer aldı.',
        'First author of I-JEPA and V-JEPA 2, spanning large image targets, video and action-conditioned models.',
      ),
      'I-JEPA',
    ],
    [
      'Adrien Bardes',
      t(
        'V-JEPA’nın ilk yazarı. Video özelliklerinin tahminini hareket ve görünüm görevleriyle sınayan ekibin parçası.',
        'First author of V-JEPA, which tested video feature prediction on motion and appearance tasks.',
      ),
      'V-JEPA',
    ],
    [
      'Nicolas Ballas · Michael Rabbat',
      t(
        'I-JEPA, V-JEPA ve V-JEPA 2 araştırmalarının ortak yazarları. Bu çalışmalar, görüntü ve video deneylerini aynı araştırma çizgisinde birleştiriyor.',
        'Co-authors of I-JEPA, V-JEPA and V-JEPA 2, connecting the image and video experiments across the series.',
      ),
      'V-JEPA 2',
    ],
    [
      'Randall Balestriero',
      t(
        'LeCun ile LeJEPA’da temsil dağılımının nasıl düzenlenebileceğini araştırdı. LeWorldModel’in de ortak yazarı.',
        'Studied distributional regularisation with LeCun in LeJEPA and co-authored LeWorldModel.',
      ),
      'LeJEPA',
    ],
    [
      'Lorenzo Mur-Labadia',
      t(
        'V-JEPA 2.1’in ilk yazarı. Ekibi, görsel temsillerde nesnelerin konumlarını korumaya odaklandı.',
        'First author of V-JEPA 2.1, studying how visual features can preserve spatial detail.',
      ),
      'V-JEPA 2.1',
    ],
    [
      'Delong Chen',
      t(
        'Görsel girdiden metin temsili tahminini inceleyen VL-JEPA’nın ilk yazarı.',
        'First author of VL-JEPA, which predicts language embeddings from visual inputs.',
      ),
      'VL-JEPA',
    ],
    [
      'Lucas Maes',
      t(
        'Piksel girdisinden dünya modeli öğrenmeyi inceleyen LeWorldModel’in ilk yazarı.',
        'First author of LeWorldModel, exploring how to learn a world model directly from pixels.',
      ),
      'LeWorldModel',
    ],
  ]
  return (
    <>
      <h2>{t('Fikri geliştirenler', 'People behind the work')}</h2>
      <p className="lead">
        {t(
          'Seçilmiş katkılar ve ilgili ilk yayınlar. Her makalede daha geniş ekibin kaydını bulabilirsin.',
          'Selected contributions with primary sources. See each paper for the wider team.',
        )}
      </p>
      {people.map(([name, body, source]) => (
        <section key={name} className="editorial">
          <h3>{name}</h3>
          <div>
            <p>{body}</p>
            <Cite name={source} />
          </div>
        </section>
      ))}
    </>
  )
}
export function Research({ t, page }: TextProps & { page: string }) {
  return (
    <>
      <div className="sectionTitle">
        <h1>{t('Araştırmalar', 'Research')}</h1>
        <span className="note">{t('Son inceleme 29 Aralık 2026', 'Reviewed 29 December 2026')}</span>
      </div>
      <nav className="tabs" aria-label={t('Araştırma bölümleri', 'Research sections')}>
        {[
          ['research', t('Bugün', 'Today')],
          ['papers', t('Makaleler', 'Papers')],
          ['people', t('Öncüler', 'Pioneers')],
        ].map(([id, label]) => (
          <a href={'#' + id} key={id} aria-current={id === page ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      {page === 'research' ? <Today t={t} /> : page === 'papers' ? <Library t={t} /> : <People t={t} />}
    </>
  )
}
export function Glossary({ t }: TextProps) {
  const [q, filter] = useState('')
  const entries = [
    [
      'JEPA',
      'Joint Embedding Predictive Architecture',
      'Bir girdinin temsilini, ilişkili bir başka girdinin temsilinden tahmin etmeyi öğrenen mimari ailesi.',
      'A family of architectures that learn to predict the embedding of an input from a related one.',
    ],
    [
      'Özdenetimli öğrenme',
      'Self-supervised learning',
      'Veri kendi eğitim sorusunu sağlar. Bir kareyi saklayıp onu hedef olarak kullanmak bir örnektir.',
      'Data supplies its own training task, for instance by hiding a frame and using it as a target.',
    ],
    [
      'Bağlam',
      'Context',
      'Tahmine açık olan ipuçları. Örneğin bir karenin çevresinde görünen pencereler.',
      'The clues available for prediction, like the visible windows around a masked patch.',
    ],
    [
      'Maske',
      'Mask',
      'Hangi bilgilerin tahminciden gizleneceğini seçen işaretleme.',
      'A selection of information to withhold from the predictor.',
    ],
    [
      'Yama',
      'Patch',
      'Bir görüntünün küçük bir bölümü. Videoda birkaç kareyi kapsayabilir.',
      'A small image region. In video a block can also cover several frames.',
    ],
    [
      'Temsil',
      'Embedding',
      'Bir öğeyi özellikleriyle özetleyen sayılar. Birlikte bir vektör oluştururlar.',
      'Numbers summarising features of an input. Together they make up a vector.',
    ],
    [
      'Gizil uzay',
      'Latent space',
      'Kodlanmış örneklerin yer aldığı matematiksel uzay. Yakınlık kullanılan ölçüye bağlıdır.',
      'A mathematical space of encoded examples. Nearness depends on the chosen distance.',
    ],
    [
      'Kodlayıcı',
      'Encoder',
      'Piksel, ses veya başka bir girdiyi bir temsile dönüştürür.',
      'Transforms pixels, audio or other input into a representation.',
    ],
    [
      'Tahminci',
      'Predictor',
      'Bağlam temsilini ve istenen konumu kullanarak hedef temsili kestirir.',
      'Estimates the target embedding from encoded context and the requested position.',
    ],
    [
      'Hedef',
      'Target',
      'Tahminin karşılaştırıldığı değer. I-JEPA’da hedef kodlayıcısının ilgili konumlardaki çıktısıdır.',
      'The comparison value. I-JEPA selects outputs at the relevant positions from a target encoder.',
    ],
    [
      'Kayıp',
      'Loss',
      'Eğitimde azaltılmaya çalışılan sayısal ölçü. Tek başına yeni bir görevde başarı kanıtı vermez.',
      'A quantity minimised during training. It alone cannot establish success on a new task.',
    ],
    [
      'Gradyanı durdurma',
      'Stop-gradient',
      'İleri hesapta değeri kullanırken geriye doğru türevin o koldan iletilmesini engeller.',
      'Uses a value in the forward calculation while blocking derivatives through that branch.',
    ],
    [
      'Üstel hareketli ortalama',
      'EMA',
      'Önceki değerle yeni değeri ağırlıklı birleştirir. Ağırlık 0.9 ise eski değer %90, yeni değer %10 katkı verir.',
      'An exponential moving average blends old and new values. With momentum 0.9, the previous estimate contributes 90% and the new value 10%.',
    ],
    [
      'Temsil çökmesi',
      'Representation collapse',
      'Farklı girdiler ayırt edilemeyecek kadar benzer kodlara gider. Bu durumda düşük hata yanıltabilir.',
      'Different inputs get indistinguishable codes. Low error can then be misleading.',
    ],
    [
      'Dünya modeli',
      'World model',
      'Bir ortamın nasıl değişebileceğini modelleyen sistem. Planlamada farklı eylemleri uygulamadan önce karşılaştırmayı sağlayabilir.',
      'A model of how an environment may change. It can support comparing actions before taking them.',
    ],
    [
      'Eyleme koşullama',
      'Action conditioning',
      'Tahmini seçilen harekete de bağlamak. Sağa itmek ve sola itmek farklı sonuçlar doğurabilir.',
      'Including a proposed action in the prediction. Pushing left or right can lead to different outcomes.',
    ],
  ]
  const matches = entries.filter((row) => normal(row.join(' ')).includes(normal(q)))
  return (
    <>
      <h1>{t('Sözlük', 'Glossary')}</h1>
      <div className="filters">
        <SearchBox
          label={t('Türkçe veya İngilizce terim ara', 'Find a term in English or Turkish')}
          value={q}
          onChange={filter}
        />
      </div>
      {matches.map(([tr, en, a, b]) => (
        <More key={tr} title={t(tr, en) + ' · ' + t(en, tr)}>
          <p>{t(a, b)}</p>
        </More>
      ))}
      {!matches.length && (
        <p role="status">
          {t('Eşleşme yok. “Temsil” veya “mask” ile dene.', 'No match. Try “embedding” or “mask”.')}
        </p>
      )}
      <Next href="#guide">{t('Adımlara dön', 'Explore the steps')}</Next>
    </>
  )
}
