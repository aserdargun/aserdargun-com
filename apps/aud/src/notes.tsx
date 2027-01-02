import { useRef } from 'react'
import { BookOpen, X, ArrowUpRight } from 'lucide-react'
import { useLanguage } from './locale'

export function Notes({ onOpen }: { onOpen: () => void }) {
  const { lang, t } = useLanguage()
  const dialog = useRef<HTMLDialogElement>(null)
  function lessonPath(code: string) {
    if (code === 'itl') return t('/itl/tr/', '/itl/')
    if (code === 'evl') return '/evl/' + lang + '/'
    return '/' + code + '/?lang=' + lang
  }
  const links = [
    ['pdt', t('Pompanın parçaları', 'Pump anatomy')],
    ['itl', t('Endüstriyel ikiz', 'Industrial twin')],
    ['tsf', t('Zaman serisinde tahmin', 'Time series forecasting')],
    ['jpa', t('Ses temsilleri', 'Audio representations')],
    ['arl', t('Ajanın çalışma döngüsü', 'Agent runtime')],
    ['lha', t('Vardiya devri', 'Shift handover')],
    ['evl', t('Hataları değerlendirme', 'Evaluating errors')],
  ]
  const title = t('Saha notları', 'Field notes')
  return (
    <>
      <button
        className="notes"
        onClick={() => {
          onOpen()
          dialog.current?.showModal()
        }}
      >
        <BookOpen />
        {title}
      </button>
      <dialog ref={dialog} aria-labelledby="notes-title">
        <div className="row">
          <h2 id="notes-title">{title}</h2>
          <button className="square" onClick={() => dialog.current?.close()} aria-label={t('Kapat', 'Close')}>
            <X />
          </button>
        </div>
        <h3>{t('Operatörü doğru anladık mı?', 'Did we understand the operator?')}</h3>
        <p>
          {t(
            'Konuşmadan metne (STT) ses kaydından yazı çıkarır. Metinden sese (TTS) yazıya bir ses verir. Operatörü ve yanıtları Supertonic 3 ile önceden seslendirdik. Aynı bildirime Sound ile üretilmiş bir pompa odası ekledik. −4 dB sinyal/gürültü oranı, ortamın ortalama gücünün konuşmanın yaklaşık 2,5 katı olması demek.',
            'Speech to text (STT) turns a recording into words. Text to speech (TTS) gives words a voice. We rendered both roles with Supertonic 3, then mixed the report with pump-room ambience made with Sound. At a signal-to-noise ratio of −4 dB, average noise power is about 2.5 times speech power.',
          )}
        </p>
        <p>
          {t(
            'Whisper Small bu dört dosyayı hazırlık sırasında çözdü. Bir kodun tek rakamı bile anlamı değiştirebilir. Hatalı örnekler ve gecikmeler ayrı bir canlandırma. Tarayıcıda ses modeli çalışmıyor.',
            'Whisper Small transcribed these four files during preparation. Even one digit can change the meaning of a code. The faulty practice lines and delays are a separate simulation. No speech model runs in this browser.',
          )}
        </p>
        <p>
          {t(
            'Bir sesli ajan, konuşmanın bittiğini algılayıp dökümden yanıt hazırlayabilir ve bunu seslendirebilir. Her aşama gecikme ekler. Aynı anda dinleyip konuşabilen Moshi gibi modeller söz kesmeyi de ele alır. Burada söz kesme düğmesi bekleyen veya çalan yanıtı iptal eder.',
            'A voice agent can detect the end of a turn, transcribe it, compose a reply and synthesize speech. Each stage adds delay. Full-duplex models such as Moshi can listen while speaking and handle interruptions. Here a button cancels a pending or playing reply.',
          )}
        </p>
        <h3>
          {t(
            'Bir teknisyenin duyduğu değişim öğrenilebilir mi?',
            'Can a model learn a change a technician hears?',
          )}
        </h3>
        <p>
          {t(
            'Neyin olağan olduğunu örneklerden öğrenebiliriz. Burada devir sabit. Mil saniyede 25 tur atıyor. Darbeli durumda her sekiz turda bir hem sesi hem titreşimi kısa süreli uyarıyoruz. Kayda göre darbenin iki kanala iletimi değişiyor. Ortam gürültüsü yalnızca sese ekleniyor.',
            'We can learn what is usual from examples. Here the shaft turns 25 times per second. In the pulsing condition an impact briefly excites sound and vibration every eight turns. The strength reaching each channel varies by sample. Room noise enters only the audio.',
          )}
        </p>
        <p>
          {t(
            'Spektrogramı okurken zamanı sağa, frekansı yukarı doğru izle. Parlak yatay çizgi sürekli tonu, dikey iz kısa bir sesi gösterebilir. 8 kHz sesin 256 örneklik Hann penceresini 64 örnek kaydırıp hızlı Fourier dönüşümü (FFT) uyguluyoruz. Renkler −64 ile −16 dBFS arasını, grafik 0 ile 2000 Hz arasını gösterir.',
            'Read time to the right and frequency upwards. A bright horizontal line can indicate a steady tone, a vertical streak a short sound. We compute a fast Fourier transform (FFT) on 256-sample Hann windows of the 8 kHz audio, advancing 64 samples each time. Colour covers −64 to −16 dBFS and the plot shows 0 to 2,000 Hz.',
          )}
        </p>
        <p>
          {t(
            'İki frekansı biz seçtik. Bir ses temel modeli daha genel temsiller öğrenebilir. Audio-JEPA, bir spektrogramın gizlenmiş bölgelerinin temsilini tahmin eder. Aynı görevde, fan sesi değişse de pompayı tanımaya yarayan özellikleri koruyup korumadığını sınayabilirsin.',
            'We picked two frequencies. An audio foundation model can learn more general representations. Audio-JEPA predicts representations of masked spectrogram regions. A useful test would be whether those features still distinguish the pump when the fan sound changes.',
          )}
        </p>
        <p>
          {t(
            'DCASE 2026 Görev 2, farklı uzaklıklardaki eşzamanlı mikrofonlarla gürültü altında anomali tespitini ele alıyor. Bizim ses ve titreşim deneyimiz ayrı bir eğitim örneği. DCASE verisi veya Audio-JEPA kullanmadık. P-101 zaman serileri ses kaydı değildir.',
            'DCASE 2026 Task 2 studies anomaly detection in noise with synchronized microphones at different distances. This audio and vibration exercise is separate. We use neither DCASE data nor Audio-JEPA. The P-101 time series are not acoustic recordings.',
          )}
        </p>
        <h3>{t('Öğrenmeye devam et', 'Keep learning')}</h3>
        <div className="links">
          {links.map(([code, label]) => (
            <a key={code} href={lessonPath(code)}>
              {code.toUpperCase()} · {label}
              <ArrowUpRight />
            </a>
          ))}
        </div>
        <h3>{t('Birincil kaynaklar', 'Primary sources')}</h3>
        <div className="links">
          <a href="https://huggingface.co/Supertone/supertonic-3">Supertonic 3 · TTS</a>
          <a href="https://arxiv.org/abs/2212.04356">Whisper · STT</a>
          <a href="https://huggingface.co/Systran/faster-whisper-small">faster-whisper-small</a>
          <a href="https://arxiv.org/abs/2410.00037">Moshi · {t('Sesli diyalog', 'Spoken dialogue')}</a>
          <a href="https://arxiv.org/abs/2507.02915">Audio-JEPA</a>
          <a href="https://dcase.community/challenge2026/task-first-shot-unsupervised-anomalous-sound-detection-for-machine-condition-monitoring">
            DCASE 2026 · {t('Görev 2', 'Task 2')}
          </a>
        </div>
      </dialog>
    </>
  )
}
