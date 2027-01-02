import { useMemo, useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Headphones,
  EyeOff,
  RotateCcw,
} from 'lucide-react'
import { useLanguage } from './locale'
import {
  channels,
  counts,
  evaluate,
  subtract,
  synth,
  trials,
  type Baseline,
  type Scores,
  type Trial,
} from './pump'
import { Scope, Toggle, useRecording, type Deck } from './player'
import { seconds, sequence } from './audio'
import { script } from './voice'

type Common = { deck: Deck; baseline: Baseline; threshold: number }
function useLabels() {
  const { t } = useLanguage()
  return {
    room: { quiet: t('Sessiz', 'Quiet'), fan: t('Fan', 'Fan'), tool: t('Havalı alet', 'Air tool') },
    sound: t('Ses', 'Audio'),
    sensor: t('Titreşim', 'Vibration'),
    both: t('Birlikte', 'Both'),
    steady: t('Sabit', 'Steady'),
    pulses: t('Darbeli', 'Pulses'),
    falseAlarm: t('Yanlış alarm', 'False alarm'),
    miss: t('Kaçırılan olay', 'Missed event'),
    hit: t('Olay yakalandı', 'Change detected'),
    correct: t('Doğru ret', 'Correct rejection'),
  }
}

function Comparison({
  trial,
  deck,
  blind = false,
  final = false,
}: {
  trial: Trial
  deck: Deck
  blind?: boolean
  final?: boolean
}) {
  const { t } = useLanguage()
  const [match, matchRoom] = useState(false)
  const room = match ? trial.room : 'quiet'
  const a = useMemo(() => synth({ seed: trial.seed, room, pulses: false }), [trial.seed, room])
  const b = useMemo(() => synth(trial), [trial])
  const diff = useMemo(() => subtract(b, a), [a, b])
  const pair = useMemo(() => sequence(a, b), [a, b])
  const [choice, choose] = useState<{ side: 'a' | 'b' | 'diff'; trial: Trial }>({ side: 'b', trial })
  const side = choice.side === 'a' && choice.trial !== trial ? 'b' : choice.side
  const switchSide = (value: typeof side) => choose({ side: value, trial })
  const paired = deck.clip === pair
  const boundary = seconds(pair) - seconds(b)
  const selected = paired ? (deck.time < boundary ? 'a' : 'b') : side
  const time = paired
    ? selected === 'a'
      ? Math.min(seconds(a), deck.time)
      : deck.time - boundary
    : undefined
  return (
    <section className="panel">
      <div className="row">
        <h2>
          <AudioLines />
          {blind ? t('Gizli kayıt', 'Hidden sample') : t('Pompa sesi', 'Pump sound')}
        </h2>
        <Toggle
          label={t('Karşılaştır', 'Compare')}
          value={selected}
          options={[
            ['a', t('A · Referans', 'A · Reference')],
            ['b', t('B · Şimdi', 'B · Current')],
            ...(!final ? [['diff', 'B − A'] as const] : []),
          ]}
          onChange={(v) => {
            deck.stop()
            switchSide(v)
          }}
        />
      </div>
      <Scope
        deck={deck}
        clip={selected === 'a' ? a : selected === 'b' ? b : diff}
        position={time}
        resumePair={paired ? () => deck.play(pair, deck.time) : undefined}
        detail={!blind}
        extra={
          <button
            className="more"
            onClick={() => {
              switchSide('b')
              deck.play(pair)
            }}
          >
            <ArrowRight />
            {t('Önce A sonra B', 'A then B')}
          </button>
        }
      />
      {!blind && (
        <p className="legend">
          <span>{t('Ses', 'Sound')}</span>
          <span>
            {t('Spektrogram (Hz) · parlak renkler daha güçlü', 'Spectrogram (Hz) · brighter means stronger')}
          </span>
          <span>{t('Titreşim', 'Vibration')}</span>
        </p>
      )}
      {!final && (
        <label className="match">
          <input
            type="checkbox"
            checked={match}
            onChange={(e) => {
              deck.stop()
              matchRoom(e.target.checked)
              switchSide('diff')
            }}
          />
          {t('A ve B için aynı ortamı kullan', 'Match the room in A and B')}
        </label>
      )}
      <p className="caption">
        {match
          ? t('A ve B aynı ortam sesini içerir. ', 'A and B contain the same room sound. ')
          : t(
              'A sessiz ortamda sabit pompa. B aynı devirdeki yeni kayıt.',
              'A is a steady pump in a quiet room. B is a new sample at the same speed.',
            )}{' '}
        {blind
          ? t(
              'Kanıtları açmadan ses dalgalarını karşılaştırabilirsin.',
              'Compare the waveforms before revealing the evidence.',
            )
          : t(
              'Çizgiyi sürükleyerek üç grafiği birlikte incele. Genlikler bağıl.',
              'Drag the cursor across all three plots. Amplitudes are relative.',
            )}
      </p>
      {!final && (
        <p className="caption" role="status">
          {selected === 'diff' &&
            (trial.pulses || room !== trial.room
              ? t('Farkı dinliyorsun. ', 'You are hearing the difference. ')
              : t('A ve B özdeş. Fark sessizlik. ', 'A and B match. Their difference is silence. '))}
          {t(
            'B − A, ortak sesi örnek örnek çıkarır. Aynı ortamı seçince yalnız eklenen darbeler kalır. Bu deneyde kayıtları kusursuz hizalayabiliyoruz.',
            'B − A subtracts the shared sound sample by sample. Match the room to leave just the added pulses. Here we can align the synthetic recordings exactly.',
          )}
        </p>
      )}
    </section>
  )
}

function Reason({ trial, scores, threshold }: { trial: Trial; scores: Scores; threshold: number }) {
  const { t, number } = useLanguage()
  const c = useLabels()
  const formatScore = (score: number) => {
    let digits = 2
    while (digits < 6 && score < threshold && Number(score.toFixed(digits)) >= threshold) digits++
    return number(score, digits)
  }
  const outcome = (score: number) =>
    score >= threshold ? (trial.pulses ? c.hit : c.falseAlarm) : trial.pulses ? c.miss : c.correct
  return (
    <>
      <div className="scores">
        {channels.map((key) => (
          <div key={key}>
            <b>
              {c[key]}
              {key === 'sound' ? ' · 875 Hz' : key === 'sensor' ? ' · 200 Hz' : ''}
            </b>
            <span>
              {formatScore(scores[key])} {scores[key] >= threshold ? '≥' : '<'} {number(threshold, 1)}
            </span>
            <strong className={scores[key] >= threshold !== trial.pulses ? 'bad' : ''}>
              {outcome(scores[key])}
            </strong>
          </div>
        ))}
      </div>
      <p>
        {trial.room === 'tool'
          ? t(
              'Havalı aletin kesik sesi de 875 Hz içerir. Titreşim kanalı bu sesi almaz. ',
              'The air tool also emits bursts at 875 Hz. They do not enter the vibration channel. ',
            )
          : trial.room === 'fan'
            ? t('Fan uğultusu yalnız ses dalgasını değiştirir. ', 'Fan noise only changes the sound wave. ')
            : t('Bu kayıtta ek ortam sesi yok. ', 'This take has no added room noise. ')}
        {trial.pulses
          ? scores.sound < threshold || scores.sensor < threshold
            ? t(
                'Her sekiz turda bir darbe var. Zayıf iletilen bir darbe eşik altında kalabilir.',
                'An impact occurs every eight turns. A weakly transmitted pulse can fall below the threshold.',
              )
            : t(
                'Her sekiz turda bir gelen darbe iki kanalda da eşiği aşıyor.',
                'The impact every eight turns crosses the threshold on both channels.',
              )
          : t(
              'Mekanik darbe eklenmedi. Eşik aşılırsa bu yanlış alarmdır.',
              'No mechanical pulses were added. Any alert here is a false alarm.',
            )}
      </p>
      <p className="caption">
        {t(
          'Karar kuralı her puanı eşikle karşılaştırır. Birleşik puan, iki puanın ortalamasıdır.',
          'The decision rule compares each score with the threshold. The combined score is their mean.',
        )}
      </p>
    </>
  )
}

export function PumpLab({
  deck,
  baseline,
  threshold,
  trial,
  change,
}: { trial: Trial; change: (v: Trial) => void } & Common) {
  const { t } = useLanguage()
  const c = useLabels()
  const scores = useMemo(() => evaluate(synth(trial), baseline), [trial, baseline])
  const update = (patch: Partial<Trial>) => {
    deck.stop()
    change({ ...trial, ...patch })
  }
  return (
    <>
      <div className="settings">
        <b>
          <Gauge />
          P-101 · {t('1500 dev/dk', '1,500 rpm')}
        </b>
        <div>
          <strong>{t('Ortam', 'Room')}</strong>
          <Toggle
            label={t('Ortam', 'Room')}
            options={(['quiet', 'fan', 'tool'] as const).map((r) => [r, c.room[r]] as const)}
            value={trial.room}
            onChange={(room) => update({ room })}
          />
        </div>
        <div>
          <strong>{t('Mekanik', 'Mechanics')}</strong>
          <Toggle
            label={t('Mekanik', 'Mechanics')}
            options={[
              ['steady', c.steady],
              ['pulses', c.pulses],
            ]}
            value={trial.pulses ? 'pulses' : 'steady'}
            onChange={(v) => update({ pulses: v === 'pulses' })}
          />
        </div>
      </div>
      <Comparison key={trial.seed} trial={trial} deck={deck} />
      <section className="task">
        <div className="row">
          <h2>{t('Ne değişti?', 'What changed?')}</h2>
          <label>
            {t('Sentetik örnek', 'Synthetic sample')}
            <select value={trial.seed} onChange={(e) => update({ seed: +e.target.value })}>
              {Array.from({ length: 24 }, (_, i) => (
                <option key={i}>{101 + i}</option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {t(
            'Önce mekaniği sabit tutup havalı aleti aç. Sonra aynı ortamda darbeleri ekle. Her 0,32 saniyede bir ses ve titreşim birlikte yükseliyor mu?',
            'Keep the mechanics steady and turn on the air tool. Then add pulses in the same room. Do sound and vibration rise together every 0.32 seconds?',
          )}
        </p>
        <Reason trial={trial} scores={scores} threshold={threshold} />
        <details>
          <summary>{t('Puan nasıl öğreniliyor?', 'How does the detector learn?')}</summary>
          <p>
            {t(
              '32 darbesiz kayıtta sessiz ortamı ve fanı tanıttık. Her 40 ms için sesteki 875 Hz ve titreşimdeki 200 Hz genliklerini hesaplıyoruz. Her kanalda en güçlü 10 pencerenin ortalaması o kaydın özelliği. Bu frekanslar bu deney için seçildi.',
              'We fit a baseline to 32 pulse-free recordings in quiet and fan conditions. Every 40 ms we measure the amplitude at 875 Hz in sound and 200 Hz in vibration. The mean of the ten strongest windows is the feature for that channel. We chose these frequencies for this experiment.',
            )}
          </p>
          <p>
            {t(
              'Puan, ölçümden normal ortalamayı çıkarıp normalin standart sapmasına bölünce bulunur. Yüksek puan bir değişim işaretidir. Eşiği Hata testi bölümünden değiştir.',
              'Subtract the normal mean from the feature and divide by its normal standard deviation. A high score suggests a change. Adjust the threshold in Error test.',
            )}
          </p>
          <Formula scores={scores} baseline={baseline} />
        </details>
      </section>
    </>
  )
}

function Formula({ scores, baseline }: { scores: Scores; baseline: Baseline }) {
  const c = useLabels()
  const { number: n } = useLanguage()
  return (
    <div className="formula">
      {(['sound', 'sensor'] as const).map((key) => (
        <p key={key}>
          {c[key]} · ({n(scores.value[key], 4)} − {n(baseline[key].mean, 4)}) / {n(baseline[key].sd, 4)} ≈{' '}
          {n(scores[key])}
        </p>
      ))}
    </div>
  )
}

export function Errors({
  threshold,
  baseline,
  setThreshold,
  open,
}: { setThreshold: (v: number) => void; open: (v: Trial) => void } & Omit<Common, 'deck'>) {
  const { t, number } = useLanguage()
  const c = useLabels()
  const [unseen, switchRoom] = useState(true)
  const [index, select] = useState(4)
  const rows = useMemo(() => trials(unseen, baseline), [unseen, baseline])
  const { scores, trial } = rows[index]
  const types = {
    falseAlarms: t('Yanlış alarm', 'False alarms'),
    misses: t('Kaçırılan olay', 'Missed events'),
  }
  return (
    <>
      <section className="panel errors">
        <div className="row">
          <h2>{t('Hangi sinyal yanılttı?', 'Which signal fooled you?')}</h2>
          <Toggle
            label={t('Test ortamı', 'Test environment')}
            options={[
              ['known', t('Tanıdık ses', 'Familiar noise')],
              ['unseen', t('Yeni ses', 'Unseen noise')],
            ]}
            value={unseen ? 'unseen' : 'known'}
            onChange={(v) => switchRoom(v === 'unseen')}
          />
        </div>
        <p>
          {t(
            '32 normal kayıttan öğrenilen profili 48 ayrı örnekte sına. Pompa 24 kayıtta sabit, 24 kayıtta darbeli. ',
            'Test a baseline learned from 32 normal samples on 48 separate recordings. The pump is steady in 24 recordings and pulsing in 24. ',
          )}
          {unseen
            ? t('Havalı alet sesi kalibrasyonda yoktu.', 'The air tool was absent during calibration.')
            : t(
                'Sessiz ortam ve fan kalibrasyonda vardı.',
                'Quiet and fan conditions were both present during calibration.',
              )}
        </p>
        <label className="threshold">
          {t('Eşik', 'Threshold')}
          <input
            type="range"
            min="0.5"
            max="6"
            step="0.1"
            value={threshold}
            onChange={(e) => setThreshold(+e.target.value)}
          />
          <span>{number(threshold, 1)}</span>
        </label>
        <table>
          <thead>
            <tr>
              <th scope="col">{t('Kanal', 'Channel')}</th>
              <th scope="col">{types.falseAlarms}</th>
              <th scope="col">{types.misses}</th>
            </tr>
          </thead>
          <tbody>
            {channels.map((key) => {
              const result = counts(rows, key, threshold)
              return (
                <tr key={key}>
                  <th scope="row">{c[key]}</th>
                  {(['falseAlarms', 'misses'] as const).map((kind) => {
                    const total = kind === 'misses' ? result.positives : result.negatives
                    const wrong = result[kind]
                    return (
                      <td key={kind}>
                        <button
                          className="metric"
                          disabled={!wrong}
                          aria-label={c[key] + ' · ' + types[kind] + ' · ' + wrong + ' / ' + total}
                          onClick={() => {
                            const next = rows
                              .map((_, i) => (index + i + 1) % rows.length)
                              .find((i) => {
                                const row = rows[i]
                                return (
                                  row.trial.pulses === (kind === 'misses') &&
                                  row.scores[key] >= threshold !== row.trial.pulses
                                )
                              })
                            if (next !== undefined) select(next)
                          }}
                        >
                          <span>
                            {wrong}
                            <small> / {total}</small>
                          </span>
                          <span className="bar">
                            <span style={{ width: (wrong / total) * 100 + '%' }} />
                          </span>
                        </button>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
        <p className="caption">
          {t(
            'Yanlış alarm, sabit pompayı işaretler. Kaçırma, darbeli pompayı atlar. Sıfırdan büyük bir sayıya dokunarak sıradaki hatayı aç.',
            'False alarms flag steady pumps. Misses overlook pulses. Select a nonzero count to inspect the next error of that kind.',
          )}
        </p>
        <div className="row inspect">
          <h3>{t('Denemeyi incele', 'Inspect a trial')}</h3>
          <div className="stepper">
            <button
              aria-label={t('Önceki deneme', 'Previous trial')}
              onClick={() => select((index + rows.length - 1) % rows.length)}
            >
              <ChevronLeft />
            </button>
            <select aria-label={t('Deneme', 'Trial')} value={index} onChange={(e) => select(+e.target.value)}>
              {rows.map((_, i) => (
                <option key={i} value={i}>
                  {t('Deneme ', 'Trial ')}
                  {i + 1}
                </option>
              ))}
            </select>
            <button
              aria-label={t('Sonraki deneme', 'Next trial')}
              onClick={() => select((index + 1) % rows.length)}
            >
              <ChevronRight />
            </button>
          </div>
          <b aria-live="polite">
            {t('Etiket', 'Label')} · {trial.pulses ? c.pulses : c.steady} · {c.room[trial.room]}
          </b>
          <button onClick={() => open(trial)}>
            <Headphones />
            {t('Pompada dinle', 'Hear in Pump')}
          </button>
        </div>
        <Reason trial={trial} scores={scores} threshold={threshold} />
      </section>
      <p className="caption">
        {t(
          'Eşiği yükseltince hangi hata azalıyor? İki kanalı birleştirmek her koşulda üstünlük sağlamaz. Sayılar bu sentetik denemelere özgü.',
          'Which error shrinks when you raise the threshold? Combining channels does not always win. These counts are specific to this synthetic set.',
        )}
      </p>
    </>
  )
}

type Answer = 'room' | 'pump' | 'both'
function draw(previous?: Answer) {
  const available = (['room', 'pump', 'both'] as const).filter((x) => x !== previous)
  const key = available[Math.floor(Math.random() * available.length)]
  const trial: Trial = {
    seed: 201 + Math.floor(Math.random() * 100),
    room: key === 'pump' ? 'quiet' : Math.random() < 0.5 ? 'fan' : 'tool',
    pulses: key !== 'room',
  }
  return { key, trial }
}
export function Blind({ deck, baseline, threshold }: Common) {
  const { lang, t } = useLanguage()
  const [{ key, trial }, next] = useState(() => draw())
  const [guess, pick] = useState<Answer>()
  const [show, reveal] = useState(false)
  const { recording, pending } = useRecording(lang + '-noisy')
  const scores = useMemo(() => evaluate(synth(trial), baseline), [trial, baseline])
  const c = useLabels()
  const labels = {
    room: t('Yalnız ortam', 'Room only'),
    pump: t('Yalnız pompa', 'Pump only'),
    both: t('İkisi de', 'Both'),
  }
  return (
    <>
      <section className="blind">
        <div className="row">
          <h2>
            <EyeOff />
            {t('Aynı devirde ne değişti?', 'What changed at the same speed?')}
          </h2>
          {recording ? (
            <button
              onClick={() =>
                deck.clip === recording && deck.phase === 'playing' ? deck.stop() : deck.play(recording)
              }
            >
              <Headphones />
              {deck.clip === recording && deck.phase === 'playing'
                ? t('Bildirimi durdur', 'Stop report')
                : t('Operatörü dinle', 'Hear operator')}
            </button>
          ) : (
            pending
          )}
        </div>
        <p>{script[lang]}</p>
      </section>
      <Comparison trial={trial} deck={deck} blind={!show} key={trial.seed} final />
      <section className="task">
        <h2>{t('Tahminin', 'Your prediction')}</h2>
        <div className="choices">
          {(['room', 'pump', 'both'] as const).map((id) => (
            <button key={id} aria-pressed={guess === id} disabled={show} onClick={() => pick(id)}>
              {labels[id]}
            </button>
          ))}
          {!show ? (
            <button className="primary" disabled={!guess} onClick={() => reveal(true)}>
              {t('Kanıtları aç', 'Reveal evidence')}
            </button>
          ) : (
            <button
              onClick={() => {
                deck.stop()
                pick(undefined)
                reveal(false)
                next(draw(key))
              }}
            >
              <RotateCcw />
              {t('Yeni vardiya', 'New shift')}
            </button>
          )}
        </div>
        {show && (
          <div className="reading">
            <h3 role="status">
              {guess === key
                ? t('Doğru tahmin. ', 'Correct prediction. ')
                : t('Gerçek etiket · ', 'Actual label · ')}
              {labels[key]} · {c.room[trial.room]} · {trial.pulses ? c.pulses : c.steady}
            </h3>
            <Reason scores={scores} trial={trial} threshold={threshold} />
            <p>
              {t(
                'Şimdi yukarıdaki titreşim izini incele. Operatörün duyduğu değişim tek başına mekanik bir arızayı kanıtlamaz.',
                'Now inspect the vibration trace above. A sound reported by the operator cannot establish a mechanical fault on its own.',
              )}
            </p>
          </div>
        )}
      </section>
    </>
  )
}
