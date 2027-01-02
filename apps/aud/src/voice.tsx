import { useState } from 'react'
import { Mic, Captions, MessageCircleQuestion, Hand } from 'lucide-react'
import { useLanguage } from './locale'
import { Scope, Toggle, useRecording, type Deck } from './player'
import transcripts from './transcripts.json'

type Field = 'code' | 'speed' | 'unit'
const fields: Field[] = ['code', 'speed', 'unit']
const replies = {
  tr: {
    code: 'Pompanın kodunu teyit edelim. P-101 mi, P-110 mu?',
    speed: 'Devir sayısını tekrar eder misiniz? Bin beş yüz mü, bin elli mi?',
    unit: 'Ölçü birimini teyit eder misiniz? Dakikadaki devir sayısı mı, hertz mi?',
  },
  en: {
    code: 'Let’s confirm the pump code. Did you say P-101 or P-110?',
    speed: 'Could you repeat the speed? Was it fifteen hundred or ten fifty?',
    unit: 'Could you confirm the unit? Is that revolutions per minute or hertz?',
  },
}
export const script = {
  tr: 'P-101 pompasında yeni bir ses var. Devir, dakikada bin beş yüz. Titreşim kaydı da değişti mi?',
  en: 'The P-101 pump sounds different. It’s running at fifteen hundred revolutions per minute. Has the vibration signal changed too?',
}

export function Voice({ deck }: { deck: Deck }) {
  const { lang, t } = useLanguage()
  const [condition, change] = useState<'clean' | 'noisy'>('clean')
  const [guess, choose] = useState('')
  const [show, reveal] = useState(false)
  const [exercise, pick] = useState(0)
  const [answer, confirm] = useState<Field>()
  const [wait, delay] = useState<'200' | '1500'>('200')
  const [cut, interrupt] = useState(false)
  const { recording, pending } = useRecording(lang + '-' + condition)
  const mistake = fields[exercise]
  const agent = useRecording(lang + '-' + (answer ?? mistake))
  const talking = agent.recording && deck.clip === agent.recording && deck.phase === 'playing'
  const target = transcripts[lang]
  const noisy = condition === 'noisy'
  const unit = t('dev/dk', 'rpm')
  const wrong = [
    ['P-110', '1500', unit],
    ['P-101', '1050', unit],
    ['P-101', '1500', 'Hz'],
  ][exercise]
  const labels = { code: t('Pompa kodu', 'Pump code'), speed: t('Sayı', 'Number'), unit: t('Birim', 'Unit') }
  const note = {
    code: t(
      'P-110, başka bir pompayı işaret eder. Kodu harf ve rakamlarıyla geri oku.',
      'P-110 would identify a different pump. Read the letter and digits back.',
    ),
    speed: t(
      '1050 ile 1500 aynı rakamları içerir. Basamakları ayrı ayrı teyit et.',
      '1050 and 1500 share the same digits. Confirm the order one digit at a time.',
    ),
    unit: t(
      '1500 dev/dk, saniyede 25 turdur. 1500 Hz yazarsan frekans 60 katına çıkar.',
      '1,500 rpm means 25 turns per second. Writing 1,500 Hz multiplies the frequency by 60.',
    ),
  }
  const captions = (
    <button className="more" aria-expanded={show} aria-controls="transcript" onClick={() => reveal(!show)}>
      <Captions />
      {t('Döküm', 'Transcript')}
    </button>
  )
  return (
    <>
      <section className="panel">
        <div className="row">
          <h2>
            <Mic />
            {t('Operatör bildirimi', 'Operator report')}
          </h2>
          <Toggle
            label={t('Dinleme koşulu', 'Listening condition')}
            options={[
              ['clean', t('Temiz', 'Clean')],
              ['noisy', t('Gürültülü', 'Noisy')],
            ]}
            value={condition}
            onChange={(value) => {
              deck.stop()
              change(value)
              interrupt(false)
            }}
          />
        </div>
        {recording ? (
          <Scope clip={recording} deck={deck} extra={captions} />
        ) : (
          <div className="pending">
            {pending}
            {captions}
          </div>
        )}
        <div id="transcript" hidden={!show} className="reading">
          <h3>{t('Okunan metin', 'Spoken script')}</h3>
          <p>{script[lang]}</p>
          <h3>{t('Konuşmadan metne (STT) · Whisper Small', 'Speech to text (STT) · Whisper Small')}</h3>
          <p>
            {t(
              'Bu iki ses dosyasını önceden yerelde işledik. Aşağıdaki çıktılara düzeltme uygulamadık.',
              'We ran the model locally on these two files in advance. These are its unedited outputs.',
            )}
          </p>
          <div className="transcripts">
            <blockquote className={!noisy ? 'active' : ''}>
              <b>{t('Temiz', 'Clean')}</b>
              {target.clean.text}
            </blockquote>
            <blockquote className={noisy ? 'active' : ''}>
              <b>{t('Gürültülü', 'Noisy')} · −4 dB SNR</b>
              {target.noisy.text}
            </blockquote>
          </div>
          <p>
            {t(
              'Temiz seste bile “P100 bir” yazıldı. Gürültüde “Pe” harfi “Ve” oldu ve soru kayboldu. Aynı cümleyi iki kez dinleyip ilk ve son sözcüklere dikkat et.',
              'Both outputs keep the digits. Listen to the final question. In noise, “Has” became “as”, turning a question into part of a statement.',
            )}
          </p>
        </div>
      </section>
      <section className="task">
        <h2>{t('Ne duydun?', 'What did you hear?')}</h2>
        <div className="choices">
          {['P-101', 'P-110', '?'].map((x) => (
            <button
              key={x}
              aria-pressed={guess === x}
              onClick={() => {
                choose(x)
                reveal(true)
              }}
            >
              {x === '?' ? t('Emin değilim', 'Unsure') : x}
            </button>
          ))}
        </div>
        <p role="status">
          {guess
            ? guess === 'P-101'
              ? t('Kodu doğru duydun.', 'You heard the code correctly.')
              : t(
                  'Kayıtta P-101 deniyor. Kodu teyit etmek iki pompayı karıştırmayı önler.',
                  'The report says P-101. Checking the code keeps the two pumps apart.',
                )
            : t(
                'Bu kurgusal bildirimi metinden sese (TTS) dönüştürdük.',
                'This fictional report uses synthetic speech (text-to-speech).',
              )}
        </p>
      </section>
      <section className="task divide">
        <div className="row">
          <h2>{t('Neyi teyit edersin?', 'What would you confirm?')}</h2>
          <Toggle
            label={t('Hatalı döküm', 'Faulty transcript')}
            options={['0', '1', '2'].map((x, i) => [x, t('Örnek ', 'Case ') + (i + 1)] as const)}
            value={String(exercise)}
            onChange={(v) => {
              deck.stop()
              pick(+v)
              confirm(undefined)
              interrupt(false)
            }}
          />
        </div>
        <p>
          {t(
            'Tek bir alanı bilerek değiştirdik. Bu alıştırma için hazırlanan satırı duyduğun bildirimle karşılaştır.',
            'We changed one field by hand. Compare this practice line with the spoken report.',
          )}
        </p>
        <div className="slip">
          <span>{t('Simülasyon', 'Simulation')}</span>
          <strong>
            {wrong[0]} · {wrong[1]} {wrong[2]}
          </strong>
        </div>
        <div className="choices">
          {fields.map((x) => (
            <button
              key={x}
              aria-pressed={answer === x}
              onClick={() => {
                deck.stop()
                confirm(x)
                interrupt(false)
              }}
            >
              {labels[x]}
            </button>
          ))}
        </div>
        {answer && (
          <p role="status">
            {answer === mistake
              ? t('Doğru. ', 'Correct. ')
              : t(
                  'Bu alan kayıttakiyle aynı. Diğer alanları kontrol et.',
                  'That field matches. Check the others. ',
                )}
            {answer === mistake && note[mistake]}
          </p>
        )}
        {answer && (
          <div className="reading">
            <h3>
              <MessageCircleQuestion />
              {t('Sesli ajan · canlandırma', 'Voice agent · simulation')}
            </h3>
            <p>
              {t(
                'Seçtiğin alan, önceden üretilmiş TTS yanıtını belirler. Bekleme süresini değiştir. Operatör yeniden konuşursa yanıtı kesmeyi dene.',
                'Your choice selects a pre-rendered TTS response. Change the wait and interrupt the agent as if the operator spoke again.',
              )}
            </p>
            <blockquote className="active">{replies[lang][answer]}</blockquote>
            <div className="row agent">
              <Toggle
                label={t('Ek gecikme', 'Added latency')}
                value={wait}
                options={[
                  ['200', '200 ms'],
                  ['1500', '1500 ms'],
                ]}
                onChange={(v) => {
                  deck.stop()
                  interrupt(false)
                  delay(v)
                }}
              />
              {agent.recording ? (
                <button
                  className="primary"
                  disabled={!!talking}
                  onClick={() => {
                    interrupt(false)
                    deck.play(agent.recording!, 0, +wait / 1000)
                  }}
                >
                  {t('Yanıtı dinle', 'Play reply')}
                </button>
              ) : (
                agent.pending
              )}
              <button
                onClick={() => {
                  deck.stop()
                  interrupt(true)
                }}
                disabled={!talking}
              >
                <Hand />
                {t('Sözünü kes', 'Interrupt')}
              </button>
            </div>
            <p role="status">
              {cut
                ? t(
                    'Yanıt iptal edildi. Sıra tekrar operatörde.',
                    'Reply cancelled. The operator has the floor.',
                  )
                : talking
                  ? deck.time < +wait / 1000
                    ? t('Bekliyor…', 'Waiting…')
                    : t('Ajan konuşuyor…', 'Agent speaking…')
                  : t(
                      'Gecikme, kayda eklenen sessizliktir. Mikrofon kullanılmaz.',
                      'The delay is added silence. No microphone is used.',
                    )}
            </p>
          </div>
        )}
      </section>
    </>
  )
}
