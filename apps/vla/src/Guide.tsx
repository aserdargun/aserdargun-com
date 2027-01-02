import { CircleHelp, X } from 'lucide-react'
import { useRef } from 'react'
import { title } from './copy'
import type { Lang } from './copy'

export function Guide({ lang }: { lang: Lang }) {
  const ref = useRef<HTMLDialogElement>(null)
  const tr = lang === 'tr'
  return (
    <>
      <button
        className="help"
        title={tr ? 'Nasıl çalışır?' : 'How it works'}
        onClick={() => ref.current?.showModal()}
      >
        <CircleHelp />
        <span>{tr ? 'Nasıl çalışır?' : 'How it works'}</span>
      </button>
      <dialog ref={ref} aria-labelledby="guide-title">
        <div className="section-heading">
          <h2 id="guide-title">{title(lang)}</h2>
          <button aria-label={tr ? 'Kapat' : 'Close'} onClick={() => ref.current?.close()}>
            <X />
          </button>
        </div>
        {tr ? (
          <>
            <p>
              Bir VLA modelinin görevi, görüntü ve dildeki ipuçlarını bir sonraki eyleme bağlamaktır. Burada
              bu ilişkiyi bir sanal denetim robotunun kamerasından adım adım izlersin.
            </p>
            <h3>1 · Talimatı değiştir</h3>
            <p>
              Emiş ve Çıkış arasında geçiş yap. Yeşil köşeler etiketle eşleşen adayı, halka ise işaretlenen
              hedefi gösterir. “Belirsiz” seçeneğinde robot hangi hattı kastettiğini sormalı. Bir kamera
              hareketi eksik sözcüğü tamamlayamaz.
            </p>
            <h3>2 · Kanıtı değiştir</h3>
            <p>
              Ön kamerada hat etiketlerini gizle. A ve B yalnızca konumları gösterir. Yan açıdan aynı
              plakaları tekrar görmeyi dene. İki açıyı da kapatırsan robot seçim yapmadan durabilir. Yerleri
              değiştirerek aynı deneyi tekrarla.
            </p>
            <h3>3 · İşaretle, oku ve doğrula</h3>
            <p>
              Önerilen eylemi uygula veya bir kadrana dokunarak kendi hedefini seç. Yakın planda robot ibrenin
              açısını 0–4 bar ölçeğine çevirir. Kendi okumanı da girebilirsin. Doğrulama adımı hedefi ve
              ibreyi ayrı puanlar. Hedefi belirleyen bir etiket görülmüşken seçimden vazgeçmek gereksiz duruş
              sayılır.
            </p>
            <p>
              Her iki yaklaşım aynı ilk kareden başlar. Hızlı kural, etiket yoksa A’yı tahmin eder. Diğeri
              önce yan açıyı dener. Eksik talimatta ikisi de yanıt bekler. Talimatı, etiket ayarını veya
              yerleşimi değiştirmek yeni bir deneme başlatır.
            </p>
            <h3>Simülasyonun sınırları</h3>
            <p>
              Bu eğitim deneyinde iki sentetik kamera görüntüsü, üç hazır talimat ve açık karar kuralları
              kullanılır. Görünen etiketler ve yakın plandaki ibre açısı simülatörden gelir. Gerçek görüntü
              tanıma, serbest metin yorumlama, eğitilmiş VLA modeli, saha doğrulaması veya makine bağlantısı
              yoktur.
            </p>
          </>
        ) : (
          <>
            <p>
              A VLA model connects visual and language cues to a next action. Follow that loop through the
              camera of a virtual inspection robot.
            </p>
            <h3>1 · Change the instruction</h3>
            <p>
              Switch between Suction and Discharge. Green corners show the matching candidate. A ring marks a
              selection. With “Unspecified”, the robot should ask which line you mean. Moving the camera
              cannot supply a missing word.
            </p>
            <h3>2 · Change the evidence</h3>
            <p>
              Hide the line labels in the front view. A and B are positions only. Try to see the same plates
              from the side. Hide both views and the robot can stop without guessing. Swap the gauges and
              repeat.
            </p>
            <h3>3 · Mark, read and verify</h3>
            <p>
              Take the suggested action or tap a dial to choose your own target. In close-up, the robot
              converts needle angle to a 0–4 bar scale. You can enter your own reading. Verification grades
              identity and reading separately. Stopping when a label has already identified the target counts
              as unnecessary.
            </p>
            <p>
              Both strategies start from the same frame. Without labels, the immediate rule guesses A. The
              other tries the side view first. Both wait for a reply if the instruction is incomplete.
              Changing the instruction, mask or layout starts a fresh trial.
            </p>
            <h3>Simulation limits</h3>
            <p>
              This exercise uses two synthetic camera views, three preset instructions and explicit rules. The
              simulator supplies visible labels and close-up needle angles. There is no image recognition,
              free-text interpretation, trained VLA inference, field validation or connection to machinery.
            </p>
          </>
        )}
      </dialog>
    </>
  )
}

export function Links({ lang }: { lang: Lang }) {
  const tr = lang === 'tr'
  const links = [
    ['cvl', tr ? 'Görüyü ölç' : 'Measure vision'],
    ['wml', tr ? 'Yeni bakışı öngör' : 'Predict the next view'],
    ['hex', tr ? 'Robotu incele' : 'Explore the robot'],
    ['pdt', tr ? 'P-101 ikizini aç' : 'Open the P-101 twin'],
  ]
  return (
    <footer>
      <h2>{tr ? 'Öğrenme yolu' : 'Learning path'}</h2>
      <nav aria-label={tr ? 'İlgili laboratuvarlar' : 'Related labs'}>
        {links.map(([code, label]) => (
          <a key={code} href={'https://aserdargun.com/' + code + '/?lang=' + lang}>
            {code.toUpperCase()} · {label} ↗
          </a>
        ))}
        <a href={'https://aserdargun.com/eng/' + (tr ? 'tr/' : '')}>
          ENG · {tr ? 'İnsansı robot mühendisliği' : 'Humanoid engineering'} ↗
        </a>
      </nav>
      <p>
        {tr
          ? 'Sentetik P-101 sahnesi ve kurallı sanal robot. Model çıkarımı, saha verisi veya gerçek makine komutu yoktur.'
          : 'Synthetic P-101 scene and rule-based virtual robot. No model inference, plant data or real machine commands.'}
      </p>
      <a href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/vla">
        {tr ? 'Kaynak kodu' : 'Source code'} ↗
      </a>
    </footer>
  )
}
