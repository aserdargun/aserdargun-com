import { type CSSProperties, useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowRightFromLine,
  Check,
  Eye,
  Image,
  MousePointerClick,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'
import { describePatch, estimate, fit, forecast, plan, simulate } from './models'
import { External, More, Next, Pager, media, type TextProps } from './ui'

function Slider({
  name,
  min,
  max,
  value,
  set,
  step = 1,
}: {
  name: string
  min: number
  max: number
  value: number
  set: (n: number) => void
  step?: number
}) {
  return (
    <label className="slider">
      {name}
      <span aria-hidden="true">{value}</span>
      <input
        aria-label={name}
        type="range"
        style={{ '--progress': (100 * (value - min)) / (max - min) + '%' } as CSSProperties}
        min={min}
        max={max}
        value={value}
        step={step}
        onChange={(e) => set(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}

function ImageLab({ t }: TextProps) {
  const [scene, change] = useState(0)
  const [tiles, cache] = useState<number[][]>([])
  const [error, fail] = useState(false)
  const [index, select] = useState(17)
  const [revealed, reveal] = useState(false)
  const grid = useRef<HTMLDivElement>(null)
  const names = [t('Tren', 'Train'), t('Tekne', 'Boat'), t('Balon', 'Balloon')]
  const selectTile = (i: number) => {
    select(i)
    reveal(false)
  }
  function readPixels(img: HTMLImageElement) {
    const canvas = document.createElement('canvas')
    const s = 48
    canvas.width = 7 * s
    canvas.height = 5 * s
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      fail(true)
      return
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    cache(
      Array.from({ length: 35 }, (_, i) =>
        describePatch(ctx.getImageData((i % 7) * s, Math.floor(i / 7) * s, s, s).data, s),
      ),
    )
    fail(false)
  }
  const guess = tiles.length ? estimate(tiles, index) : []
  const actual = tiles[index]
  const loss = actual && guess.reduce((sum, v, k) => sum + Math.abs(v - actual[k]), 0) / 3
  const labels = [
    t('Parlaklık', 'Brightness'),
    t('Kırmızı baskınlığı', 'Red dominance'),
    t('Kenar farkı', 'Edge contrast'),
  ]
  const position = (i: number) =>
    t(
      `Satır ${Math.floor(i / 7) + 1}, sütun ${(i % 7) + 1}`,
      `Row ${Math.floor(i / 7) + 1}, column ${(i % 7) + 1}`,
    )
  return (
    <>
      <section className="two">
        <div>
          <h2>{t('Bir parça gizle', 'Hide a patch')}</h2>
          <p>
            {t(
              'Görüntüde bir kare seç. Komşularının özellikleri gizli kareyi ne kadar iyi açıklıyor? Gökyüzünde ve trenin üstünde ayrı ayrı dene.',
              'Choose a tile. How well can nearby features explain the hidden region? Try the sky, then a train window.',
            )}
          </p>
          <Pager
            title={t('Görsel', 'Picture')}
            active={scene}
            labels={names}
            onChange={(n) => {
              if (n !== scene) {
                change(n)
                cache([])
                selectTile(n === 2 ? 24 : 17)
              }
            }}
          />
          <div className="metrics" aria-live="polite">
            <p>{position(index)}</p>
            {actual && (
              <>
                <div className="values">
                  <strong>{t('Özellik', 'Feature')}</strong>
                  <b>{t('Tahmin', 'Estimate')}</b>
                  <b>{t('Hedef', 'Target')}</b>
                </div>
                {labels.map((label, k) => (
                  <div className="values" key={k}>
                    <span>{label}</span>
                    <span>{guess[k].toFixed(3)}</span>
                    <span>{revealed ? actual[k].toFixed(3) : '?'}</span>
                  </div>
                ))}
                {revealed && (
                  <p>
                    <strong>
                      {t('Ortalama mutlak hata', 'Mean absolute error')} {loss.toFixed(3)}
                    </strong>
                  </p>
                )}
              </>
            )}
            {error && (
              <p role="alert">
                {t(
                  'Görüntü okunamadı. Başka bir sahne seç.',
                  'Unable to read the image. Select another scene.',
                )}
              </p>
            )}
          </div>
          <button disabled={!actual} className="primary" onClick={() => reveal(!revealed)}>
            {revealed ? <RotateCcw /> : <Eye />}
            {revealed ? t('Yeniden gizle', 'Mask again') : t('Hedefle karşılaştır', 'Compare with target')}
          </button>
        </div>
        <div>
          <div
            className="tiles"
            ref={grid}
            role="group"
            aria-label={t(
              'Hedef seçimi. Yön tuşlarını kullanabilirsin.',
              'Target tiles. Use arrow keys to move.',
            )}
          >
            <img
              key={scene}
              alt={names[scene]}
              src={media[scene]}
              onLoad={(e) => readPixels(e.currentTarget)}
              onError={() => fail(true)}
            />
            {Array.from({ length: 35 }, (_, i) => (
              <button
                key={i}
                tabIndex={i === index ? 0 : -1}
                aria-label={position(i)}
                aria-pressed={index === i}
                className={i === index ? (revealed ? 'revealed' : 'hiddenTile') : ''}
                onKeyDown={(e) => {
                  const dest: Record<string, number> = {
                    ArrowRight: i % 7 === 6 ? i : i + 1,
                    ArrowLeft: i % 7 === 0 ? i : i - 1,
                    ArrowDown: i > 27 ? i : i + 7,
                    ArrowUp: i < 7 ? i : i - 7,
                  }
                  if (e.key in dest) {
                    e.preventDefault()
                    selectTile(dest[e.key])
                    grid.current?.querySelectorAll('button')[dest[e.key]].focus()
                  }
                }}
                onClick={() => selectTile(i)}
              >
                {i === index && !revealed ? '?' : ''}
              </button>
            ))}
          </div>
          <p className="note">
            {t(
              'Bu deney görüntüden ölçüm yapar. Özellikler ve komşuluk kuralı elle tanımlıdır. I-JEPA, kullanacağı özellikleri veriden öğrenir.',
              'This measures real image values with hand-crafted features and a fixed neighbour rule. I-JEPA learns features from data.',
            )}
          </p>
        </div>
      </section>
      <More title={t('Hesap nasıl yapılıyor?', 'How does the calculation work?')}>
        <p>
          {t(
            'Her karo 48 × 48 örneğe indirgenir. Üç sayı kullanırız. İlki ortalama parlaklık, ikincisi kırmızının diğer iki kanalı aşma miktarı, üçüncüsü bitişik piksellerin ortalama parlaklık farkıdır. Hepsi 0 ile 1 arasındadır.',
            'Each tile is sampled at 48 × 48. Its three coordinates measure average brightness, excess red over the mean of green and blue, and mean brightness difference between adjacent pixels. All range from 0 to 1.',
          )}
        </p>
        <p>
          {t(
            'Tahmin sadece üst, alt, sağ ve soldaki mevcut komşuların ortalamasıdır. Hedefi açınca üç mutlak farkın ortalamasını görürsün. Hata küçük olsa bile nesneyi tanımış sayılmayız.',
            'The prediction averages available neighbours above, below, left and right. Reveal the target to see the mean of the three absolute differences. A small error alone cannot establish object recognition.',
          )}
        </p>
      </More>
      <Next href="#motion">{t('Hareketi öğren', 'Learn motion')}</Next>
    </>
  )
}

const total = 200
function fmt(n: number) {
  return n > 0 && n < 0.0001 ? n.toExponential(2) : n.toFixed(4)
}
function MotionLab({ t }: TextProps) {
  const [start, setStart] = useState(4)
  const [speed, setSpeed] = useState(3)
  const [stopped, stop] = useState(false)
  const [series, update] = useState(() => fit(0))
  const count = series.length - 1
  const [running, run] = useState(false)
  const model = series[count]
  const { prediction, target } = forecast(model, start, speed, stopped)
  const complete = count === total
  useEffect(() => {
    if (!running) return
    if (complete) {
      run(false)
      return
    }
    const timer = window.setInterval(
      () =>
        update((history) => {
          const remaining = total + 1 - history.length
          return remaining > 0
            ? [...history, ...fit(Math.min(2, remaining), history.at(-1)).slice(1)]
            : history
        }),
      32,
    )
    return () => window.clearInterval(timer)
  }, [running, complete])
  const curve = series
    .slice(0, count + 1)
    .map((m, i) => `${i * 3},${148 - (140 * m.loss) / series[0].loss}`)
    .join(' ')
  return (
    <>
      <section className="two motion">
        <div>
          <h2>{t('Hareketi öğren', 'Learn motion')}</h2>
          <p>
            {t(
              'Bir noktayı iki karede gör. Üçüncü karede nerede olacağını model tahmin etsin.',
              'Watch a dot in two frames. Let the model predict its position in the third.',
            )}
          </p>
          <div className="buttons">
            <button
              className="primary"
              onClick={() => {
                if (complete) update(fit(0))
                run(!running)
              }}
            >
              {running ? <Pause /> : <Play />}
              {running
                ? t('Duraklat', 'Pause')
                : complete
                  ? t('Tekrar eğit', 'Retrain')
                  : count
                    ? t('Devam et', 'Resume')
                    : t('Modeli eğit', 'Train model')}
            </button>
            <button
              className="outline"
              onClick={() => {
                run(false)
                update(fit(0))
                setStart(4)
                setSpeed(3)
                stop(false)
              }}
            >
              <RotateCcw />
              {t('Sıfırla', 'Reset')}
            </button>
          </div>
          <Slider name={t('Hız', 'Speed')} min={1} max={6} value={speed} set={setSpeed} />
          <Slider name={t('Başlangıç', 'Start')} min={2} max={10} value={start} set={setStart} />
          <label className="check">
            <input type="checkbox" checked={stopped} onChange={(e) => stop(e.target.checked)} />
            {t('Son karede aniden dur', 'Stop suddenly in the last frame')}
          </label>
        </div>
        <div>
          <div className="frames">
            <div>
              {[start, start + speed, target].map((x, i) => (
                <div className="frame" key={i}>
                  <b>{i + 1}</b>
                  <div className="track">
                    <i style={{ left: (100 * x) / 24 + '%' }} className={i === 2 ? 'orange' : ''} />
                    {i === 2 && <i style={{ left: (100 * prediction) / 24 + '%' }} className="ring" />}
                  </div>
                </div>
              ))}
            </div>
            <div className="legend">
              <span>
                <i className="ring" />
                {t('Tahmin', 'Prediction')} {prediction.toFixed(2)}
              </span>
              <span>
                <i className="orange" />
                {t('Hedef', 'Target')} {target.toFixed(2)}
              </span>
            </div>
          </div>
          <div className="chart">
            <h3>
              {t('Tahmin hatası', 'Prediction error')} {Math.abs(prediction - target).toFixed(3)}
            </h3>
            <div className="graph">
              <span>{series[0].loss.toFixed(3)}</span>
              <svg
                viewBox="0 0 600 150"
                preserveAspectRatio="none"
                role="img"
                aria-label={t('Adımlara göre eğitim kaybı', 'Training loss by step')}
              >
                <polyline
                  points={curve}
                  stroke="currentColor"
                  strokeWidth="3.5"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
                <circle
                  cx={count * 3}
                  cy={148 - (140 * model.loss) / series[0].loss}
                  r="4.5"
                  fill="currentColor"
                />
              </svg>
              <span>0</span>
            </div>
            <div className="ticks">
              {[0, 50, 100, 150, 200].map((n) => (
                <span key={n}>{n}</span>
              ))}
            </div>
            <p>
              {t('Eğitim adımı', 'Training step')} {count} / 200 · {t('Kayıp', 'Loss')} {fmt(model.loss)}
            </p>
          </div>
        </div>
      </section>
      <p className="note" role="status">
        {stopped
          ? t(
              'Model yalnızca sabit hız örnekleriyle eğitiliyor. Eğitim kaybı düşükken bile ani duruşu kaçırabiliyor.',
              'The model trains on constant speeds. It can miss a sudden stop despite low training loss.',
            )
          : t(
              'Tarayıcında 144 sentetik diziden öğrenen küçük bir model. Eğitimden sonra ani duruşu dene ve üstteki hatayı grafikteki eğitim kaybıyla karşılaştır.',
              'A small model learns from 144 synthetic sequences in your browser. Try the sudden stop after training. Compare the test error above the graph with the training loss.',
            )}
      </p>
      <More title={t('Hesap nasıl yapılıyor?', 'How does the calculation work?')}>
        <p>
          {t(
            'Eğitim verisinde konum x sabit hızla değişir. Parlaklık b rastgele değişimi temsil eden −1 ve +1 değerlerini alır. Kodlayıcı konumu korur ve parlaklığa vereceği ağırlığı öğrenir. Böylece her girdiye aynı çıktıyı veremez.',
            'In training, position x moves at a constant rate. Brightness b takes the values −1 and +1 in every combination. The encoder keeps position and learns how much brightness matters. Its fixed position term prevents a constant output.',
          )}
        </p>
        <p className="math">
          z = (x − 12) / 12 + θ b<br />
          ẑ₃ = z₂ + w (z₂ − z₁)
          <br />θ = {model.theta.toFixed(5)} · w = {model.w.toFixed(5)} · ξ = {model.teacher.toFixed(5)}
        </p>
        <p>
          {t(
            'Her adımda tüm diziler üzerindeki ortalama karesel hata, θ ve w için gradyan inişini belirler. Hedef üçüncü kareden gelir. Hedef kolundan gradyan geçmez. ξ ← 0.94ξ + 0.06θ. Bu deney V-JEPA ağırlıklarını kullanmaz.',
            'At each step, gradient descent updates θ and w on mean squared error across all sequences. The third frame provides the target. Its branch carries no gradient. ξ ← 0.94ξ + 0.06θ. This experiment uses no V-JEPA weights.',
          )}
        </p>
        <p>
          {t(
            'Test dizisinin parlaklıkları 0.5, −0.5 ve 0.25. İlk iki kare gerçek konumları gösterir. Son karede her iki temsil de 12(1+z) ile konum ölçeğine taşınır. Üstteki hata bu iki işaret arasındaki mutlak uzaklıktır. Kaydırıcılar sadece test dizisini değiştirir.',
            'Test brightness values are 0.5, −0.5 and 0.25. The first two frames show input positions. The last maps both embeddings onto position units via 12(1+z). Test error measures the absolute distance between those marks. Sliders affect only the test sequence.',
          )}
        </p>
      </More>
      <Next href="#action">{t('Eylem seç', 'Choose an action')}</Next>
    </>
  )
}

function ActionLab({ t }: TextProps) {
  const [x, move] = useState(4)
  const [goal, setGoal] = useState(8)
  const [steps, setSteps] = useState(2)
  const [friction, setFriction] = useState(0)
  const [last, lastAction] = useState<number | null>(null)
  const options = plan(x, goal, steps, friction)
  const best = options[0]
  return (
    <>
      <section className="two">
        <div>
          <h2>{t('Hedefe yaklaş', 'Approach the goal')}</h2>
          <p>
            {t(
              'Bir hareket seçmeden önce beş olasılığı karşılaştır. Aynı hareketi birkaç adım sürdürürsen hangisi seni turuncu hedefe en çok yaklaştırır?',
              'Compare five options before moving. If you repeat one action for several steps, which gets closest to the orange goal?',
            )}
          </p>
          <Slider name={t('Hedef', 'Goal')} min={0} max={10} value={goal} set={setGoal} />
          <Slider name={t('Adım sayısı', 'Steps')} min={1} max={4} value={steps} set={setSteps} />
          <Slider
            name={t('Sürtünme', 'Friction')}
            min={0}
            max={0.75}
            step={0.25}
            value={friction}
            set={setFriction}
          />
          <button
            className="outline"
            onClick={() => {
              move(4)
              setGoal(8)
              setSteps(2)
              setFriction(0)
              lastAction(null)
            }}
          >
            <RotateCcw />
            {t('Sıfırla', 'Reset')}
          </button>
        </div>
        <div>
          <div className="frames world" aria-live="polite">
            <div className="track">
              <i className="orange" style={{ left: goal * 10 + '%' }} />
              <i style={{ left: x * 10 + '%' }} />
              <i className="ring" style={{ left: best.end * 10 + '%' }} />
            </div>
            <div className="legend">
              <span>
                <i />
                {t('Konum', 'Position')} {x}
              </span>
              <span>
                <i className="ring" />
                {t('Öneri', 'Best end')} {best.end}
              </span>
              <span>
                <i className="orange" />
                {t('Hedef', 'Goal')} {goal}
              </span>
            </div>
          </div>
          {last !== null && (
            <p role="status">
              {t('Uygulanan eylem', 'Action taken')} {last} · {t('Yeni konum', 'New position')} {x}
            </p>
          )}
          <p>
            {t(
              'Seçtiğin hareketin ilk adımını uygula. Sonra planı tekrar incele.',
              'Take the first step of one action. Then review the updated plan.',
            )}
          </p>
          <div className="plans">
            <div>
              <strong>{t('Eylem', 'Action')}</strong>
              <strong>
                {steps} {t('adım sonra', 'steps later')}
              </strong>
              <strong>{t('Maliyet', 'Cost')}</strong>
            </div>
            {options.map(({ action, end, cost }) => (
              <button
                key={action}
                className={best.action === action ? 'correct' : ''}
                onClick={() => {
                  move(simulate(x, action, 1, friction))
                  lastAction(action)
                }}
              >
                <span>
                  {action > 0 ? '+' : ''}
                  {action}
                  {best.action === action && <Check />}
                </span>
                <span>{end}</span>
                <span>
                  {cost.toFixed(2)}
                  <ArrowRight />
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <More title={t('Hesap nasıl yapılıyor?', 'How does the calculation work?')}>
        <p>
          {t(
            'Her aday eylem için son konum = konum + adım × eylem × (1 − sürtünme). Konumu 0 ile 10 arasına sıkıştırırız. Maliyet, son konumla hedefin farkının karesidir. Eşitlikte daha küçük hareket kazanır.',
            'For each action, end = position + steps × action × (1 − friction), clipped to [0, 10]. Cost is the squared distance to the goal. Smaller moves win ties.',
          )}
        </p>
        <p>
          {t(
            'Bu, kuralları elle yazılmış bir planlama alıştırması. V-JEPA 2-AC robot kayıtlarından eylemlerin etkisini temsil uzayında öğrenir. Burada hiçbir robot veya dış sistem kontrol edilmiyor.',
            'This planner uses a hand-written rule. V-JEPA 2-AC learns action effects from robot recordings in embedding space. No robot or external system is connected.',
          )}
        </p>
        <External href="https://github.com/facebookresearch/vjepa2">
          {t('V-JEPA 2 deney kodu', 'V-JEPA 2 experiment code')}
        </External>
      </More>
      <Next href="#research">{t('Araştırmaları keşfet', 'Explore research')}</Next>
    </>
  )
}

export function Experiments({ t, page }: TextProps & { page: string }) {
  return (
    <>
      <h1>{t('Deneyler', 'Experiments')}</h1>
      <nav className="rail" aria-label={t('Deney seç', 'Choose experiment')}>
        <a href="#image" aria-current={page === 'image' ? 'page' : undefined}>
          <Image />
          {t('Görüntü', 'Image')}
        </a>
        <a href="#motion" aria-current={page === 'motion' ? 'page' : undefined}>
          <ArrowRightFromLine />
          {t('Hareket', 'Motion')}
        </a>
        <a href="#action" aria-current={page === 'action' ? 'page' : undefined}>
          <MousePointerClick />
          {t('Eylem', 'Action')}
        </a>
      </nav>
      {page === 'image' ? <ImageLab t={t} /> : page === 'motion' ? <MotionLab t={t} /> : <ActionLab t={t} />}
    </>
  )
}
