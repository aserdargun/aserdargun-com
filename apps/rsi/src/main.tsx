import { useState } from 'react'
import { ArrowRight, Check, Eye, RotateCcw, Undo2, LockKeyhole } from 'lucide-react'
import { start, Next, Slider, Notebook, type LabProps, type T } from '@aserdargun/lab-ui'
import {
  examples,
  score,
  miss,
  large,
  training,
  calibration,
  unseen,
  rounds,
  propose,
  review,
  run,
  type Marble,
} from './model'
import { lesson } from './lesson'
import '../../jpa/src/style.css'
import '@aserdargun/lab-ui/lab.css'
import './style.css'

function Marbles({ data, threshold, t }: { data: Marble[]; threshold: number; t: T }) {
  return (
    <div className="marbles">
      {data.map((m, i) => {
        const wrong = miss(m, threshold),
          right = large(m.measured, threshold)
        const side = right ? t('Sağ', 'Right') : t('Sol', 'Left')
        return (
          <div key={i} className={wrong ? 'missed' : ''}>
            <span className="ball" style={{ width: 1.7 + m.measured * 0.09 + 'em' }}>
              {m.measured.toLocaleString(t('tr', 'en'))}
            </span>
            <b>
              {side} {wrong ? '×' : '✓'}
            </b>
            <span className="sr">{wrong ? t('Yanlış', 'Wrong') : t('Doğru', 'Correct')}</span>
          </div>
        )
      })}
    </div>
  )
}
function Sort({ t }: { t: T }) {
  const [value, set] = useState(13)
  const hits = score(examples, value)
  const errors = examples.filter((m) => miss(m, value))
  return (
    <section className="lab-block">
      <div>
        <h2>{t('İki kutu, tek eşik', 'Two bins, one threshold')}</h2>
        <p>
          {t(
            'Çapı 15 mm ve üzerindeki bilyeler sağa, diğerleri sola gitmeli. Makine, ölçüm eşik değerine ulaştığında sağ kutuyu seçiyor. On bilyeyi de doğru ayırabilir misin?',
            'Marbles of 15 mm and above belong on the right. Smaller ones go left. The machine picks the right bin once a reading reaches its threshold. Can you sort all ten?',
          )}
        </p>
        <Slider label={t('Eşik', 'Threshold')} value={value} min={9} max={20} unit=" mm" onChange={set} />
        <div className="buttons">
          <button className="outline" onClick={() => set(13)}>
            <RotateCcw />
            {t('Sıfırla', 'Reset')}
          </button>
          <Next to="recursive">{t('Aramayı dene', 'Try the search')}</Next>
        </div>
      </div>
      <div className="board">
        <h3>{t('Ölçüm (mm) ve seçilen kutu', 'Reading (mm) and chosen bin')}</h3>
        <Marbles data={examples} threshold={value} t={t} />
        <div role="status">
          <div className="stats">
            <div>
              <span>{t('Sol kutu', 'Left bin')}</span>
              <b>{examples.filter((m) => m.measured < value).length}</b>
            </div>
            <div>
              <span>{t('Sağ kutu', 'Right bin')}</span>
              <b>{examples.filter((m) => m.measured >= value).length}</b>
            </div>
            <div>
              <span>{t('Doğru', 'Correct')}</span>
              <b>{hits} / 10</b>
            </div>
          </div>
          <p className="reason">
            {errors.length
              ? t('Yanlış kutuya gidenler', 'Misplaced') +
                ' · ' +
                errors.map((m) => m.measured).join(', ') +
                ' mm. ' +
                (value < 15
                  ? t('Eşiği yükseltmeyi dene.', 'Try a higher threshold.')
                  : t('Eşiği düşürmeyi dene.', 'Try a lower threshold.'))
              : t(
                  'Hepsi doğru. Şimdiye kadar eşiği sen seçtin. Sırada, makinenin bu ayarı nasıl bulacağı var.',
                  'All correct. So far you chose the threshold. Next, explore how the machine might find it.',
                )}
          </p>
        </div>
      </div>
    </section>
  )
}
function Loop({ t }: { t: T }) {
  const [n, move] = useState(0)
  const [step, choose] = useState(8)
  const initial = { threshold: 4, step }
  const fixed = run(false, n, initial),
    adaptive = run(true, n, initial)
  const a = adaptive[n],
    f = fixed[n],
    done = n === rounds
  const p = propose(a, true)
  const hits = (v: number) => score(training, v)
  const options = n > 0 ? propose(adaptive[n - 1], true) : p
  const reset = () => {
    move(0)
    choose(8)
  }
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{t('Arayan yöntem değişirse', 'Changing the search')}</h2>
          <p>
            {t(
              'İki makine de 4 mm’den başlıyor. Her turda dört eşik deneyip en iyi puanı koruyor. Biri aynı uzaklıklarda arıyor. Diğeri hangi uzaklıkta arayacağını da değiştiriyor.',
              'Both machines start at 4 mm. Each tries four thresholds per round and keeps its best score. One probes fixed distances. The other can also change how far it searches.',
            )}
          </p>
          <Slider
            label={t('Başlangıç adımı', 'Starting step')}
            value={step}
            min={3}
            max={12}
            unit=" mm"
            onChange={(s) => {
              choose(s)
              move(0)
            }}
          />
          <p className="note">
            {t(
              'Adımı değiştirirsen yeni bir koşu başlar. Önce 8, sonra 11 ile karşılaştır.',
              'Changing the step restarts the run. Compare 8 with 11.',
            )}
          </p>
          <div className="buttons">
            <button className="primary" disabled={done} onClick={() => move(n + 1)}>
              {done ? t('Bütçe bitti', 'Budget spent') : t('Bir tur çalıştır', 'Run one round')}
              <ArrowRight />
            </button>
            <button className="outline" disabled={!n} onClick={() => move(n - 1)}>
              <Undo2 />
              {t('Geri al', 'Undo')}
            </button>
            <button className="outline" onClick={reset}>
              <RotateCcw />
              {t('Sıfırla', 'Reset')}
            </button>
          </div>
          <p className="note">
            {t('Her yöntem için', 'Per method')} · {n * 4} / {4 * rounds}{' '}
            {t('aday puanlandı', 'candidates scored')}
          </p>
          {done && <Next to="review">{t('Yeni bilyelerle sına', 'Test on fresh marbles')}</Next>}
        </div>
        <div className="board">
          <div role="status">
            <h3>
              {t('Tur', 'Round')} {n} / {rounds}
            </h3>
            {[f, a].map((v, i) => (
              <div key={i} className="meter">
                <div>
                  <b>{i ? t('Değişen adım', 'Adaptive step') : t('Sabit adım', 'Fixed step')}</b>
                  <b>{hits(v.threshold)} / 18</b>
                </div>
                <div className="score-track">
                  <div style={{ width: (hits(v.threshold) / 18) * 100 + '%' }} />
                </div>
                <span>
                  {t('Eşik', 'Threshold')} {v.threshold} mm · {t('Adım', 'Step')} {v.step} mm
                </span>
              </div>
            ))}
            <p className="reason">
              {done
                ? hits(a.threshold) > hits(f.threshold)
                  ? t(
                      'Bu başlangıçta adımı değiştirmek işe yaradı. Aynı bütçeyle farklı bir başlangıç dene.',
                      'Here the changing step helped. Try another start with the same budget.',
                    )
                  : hits(a.threshold) === hits(f.threshold)
                    ? t(
                        'Eşit puan. Zaten iyi bir eşiğe ulaşan sabit yöntemle aynı sonucu alabilirsin.',
                        'A tie. The fixed method can reach a good threshold too.',
                      )
                    : t(
                        'Bu kez sabit yöntem önde. Adımı değiştirmek her zaman kazandırmaz.',
                        'Fixed search leads here. A changing step need not win.',
                      )
                : n === 0
                  ? t(
                      'İlk turda iki yöntem de aynı noktadan ayrılacak. Hangisi 15’e daha çok yaklaşır?',
                      'Both methods will leave the same starting point. Which gets closer to 15?',
                    )
                  : adaptive[n - 1].threshold === a.threshold
                    ? t(
                        'Puan artmadı. Eşik kaldı. Yeni adım bir sonraki aday listesini belirliyor.',
                        'No score gain. The threshold stayed. The new step determines the next list.',
                      )
                    : t(
                        'Seçilen eşik ve adım birlikte bir sonraki tura geçiyor.',
                        'The chosen threshold and step both pass to the next round.',
                      )}
            </p>
            {!done && (
              <p>
                <strong>{t('Sonraki dört eşik', 'Next four thresholds')}</strong> ·{' '}
                {p.candidates.map((c) => c.threshold).join(', ')} mm
              </p>
            )}
          </div>
          <table>
            <caption>
              {t('Değişen adım', 'Adaptive step')} · {t('Tur', 'Round')} {n || 1}{' '}
              {n ? '' : t('önizlemesi', 'preview')}
            </caption>
            <thead>
              <tr>
                <th>{t('Eşik', 'Threshold')}</th>
                <th>{t('Adım', 'Step')}</th>
                <th>{t('Doğru', 'Correct')}</th>
              </tr>
            </thead>
            <tbody>
              {options.candidates.map((c, i) => (
                <tr key={i}>
                  <td>{c.threshold} mm</td>
                  <td>{c.step} mm</td>
                  <td>
                    {n ? c.hits : '–'}{' '}
                    {n > 0 && options.initial < c.hits && a.threshold === c.threshold ? '✓' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <Notebook title={t('İki yöntemin kuralı ve tur geçmişi', 'Rules and round history')}>
        <p>
          {t(
            'Örnekler 6–23 mm arası 18 tam sayı. Sabit yöntem ±s ve ±2s dener. Diğeri ±s ve ±⌊s/2⌋ dener, en az 1 mm ilerler. Puan yükselirse en yüksek puanlı ilk adayı alır. Yükselmezse eşiği tutup adımı yarıya indirir. Negatif eşikler herkesi sağa yollar.',
            'The 18 examples are integers from 6 to 23 mm. Fixed search probes ±s and ±2s. The other probes ±s and ±⌊s/2⌋ with a minimum step of 1 mm. It takes the first highest-scoring improvement. On a stall it keeps the threshold and halves the step. Negative thresholds send everything right.',
          )}
        </p>
        <p>
          {t(
            'Bütçe her yöntem için 16 aday değerlendirmesi. Aynı aday tekrar denenebilir. Adım üretme kuralını tasarımcı belirledi. Bu örnek sınırlı bir arama yönteminin nasıl kendini değiştirebildiğini gösterir.',
            'Each method has 16 candidate evaluations. Candidates can repeat. The designer specified the available step rules. The example illustrates how a limited search method can change itself.',
          )}
        </p>
        <table>
          <caption>{t('Eşik / adım (mm)', 'Threshold / step (mm)')}</caption>
          <thead>
            <tr>
              <th>{t('Tur', 'Round')}</th>
              <th>{t('Sabit', 'Fixed')}</th>
              <th>{t('Değişen', 'Adaptive')}</th>
            </tr>
          </thead>
          <tbody>
            {adaptive.map((v, i) => (
              <tr key={i}>
                <td>{i}</td>
                <td>
                  {fixed[i].threshold} / {fixed[i].step}
                </td>
                <td>
                  {v.threshold} / {v.step}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Notebook>
    </>
  )
}
function Review({ t }: { t: T }) {
  const [threshold, change] = useState(18)
  const [open, reveal] = useState(false)
  const [decision, decide] = useState<number | null>(null)
  const [old, candidate] = review(threshold)
  const reset = () => {
    change(18)
    reveal(false)
    decide(null)
  }
  return (
    <section className="lab-block">
      <div>
        <h2>{t('Kazanç kalıcı mı?', 'Does the gain last?')}</h2>
        <p>
          {t(
            'Yeni bir tezgâhta ölçer çapı 3 mm fazla okuyor. Eski eşik 15 mm. Bu tezgahta iyi görünen bir aday seç. Sonra ayarı kilitle ve başka bir ölçerde saklanan on bilyeyi aç.',
            'A new bench overreads diameters by 3 mm. The old threshold is 15 mm. Choose a strong candidate here, then lock it and reveal ten fresh marbles measured by another instrument.',
          )}
        </p>
        {!open ? (
          <Slider
            label={t('Aday eşik', 'Candidate threshold')}
            min={12}
            max={21}
            value={threshold}
            onChange={change}
            unit=" mm"
          />
        ) : (
          <p>
            <LockKeyhole /> {t('Kilitli eşik', 'Locked threshold')} · {threshold} mm
          </p>
        )}
        <div className="buttons">
          {!open ? (
            <button className="primary" onClick={() => reveal(true)}>
              <Eye />
              {t('Kilitle ve sına', 'Lock and test')}
            </button>
          ) : decision === null ? (
            <>
              <button className="primary" onClick={() => decide(0)}>
                <Undo2 />
                {t('Eskiye dön', 'Roll back')}
              </button>
              <button className="outline" onClick={() => decide(1)}>
                <Check />
                {t('Adayı tut', 'Keep candidate')}
              </button>
            </>
          ) : null}
          <button className="outline" onClick={reset}>
            <RotateCcw />
            {t('Baştan dene', 'Restart')}
          </button>
        </div>
        <p className="note">
          {t(
            'Tekrar oynarsan aynı bilyeleri göreceksin. Sonraki denemeleri bağımsız test sayamazsın.',
            'The same marbles return on a replay. Later attempts cannot count as independent tests.',
          )}
        </p>
      </div>
      <div className="board">
        <div role="status">
          <h3>
            {open
              ? t('Yeni ölçer · doğru ölçüm', 'Fresh instrument · accurate readings')
              : t('Geliştirme · ölçüm +3 mm', 'Development · reading +3 mm')}
          </h3>
          <Marbles data={open ? unseen : calibration} threshold={threshold} t={t} />
          <table>
            <caption>{t('On bilyede doğru sayısı', 'Correct out of ten')}</caption>
            <thead>
              <tr>
                <th>{t('Eşik', 'Threshold')}</th>
                <th>{t('Geliştirme', 'Development')}</th>
                <th>{t('Saklı test', 'Holdout')}</th>
              </tr>
            </thead>
            <tbody>
              {[old, candidate].map((r, i) => (
                <tr key={i}>
                  <td>
                    {i ? t('Aday', 'New') : t('Eski', 'Old')} · {r.threshold}
                  </td>
                  <td>{r.dev}</td>
                  <td>{open ? r.test : '?'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="reason">
            {!open
              ? t(
                  'Yukarıda her bilyenin ölçümünü ve adayın seçtiği kutuyu görüyorsun. Diğer ölçerde ne bekliyorsun?',
                  'Each marble shows its reading and the bin chosen by your candidate. What will the other instrument show?',
                )
              : candidate.test === old.test
                ? t(
                    'Aynı test puanı. Bu sonuç adayın üstünlüğünü göstermiyor.',
                    'Equal test scores. This result gives no evidence of a gain.',
                  )
                : candidate.dev > old.dev
                  ? t(
                      'Geliştirme puanı yükseldi ama saklı test puanı düştü. Yeni eşik ilk ölçerin hatasına uydu.',
                      'Development improved but the holdout score fell. Your new threshold learned the first instrument’s error.',
                    )
                  : t(
                      'Aday saklı örneklerde daha çok hata yaptı. Bu iki ölçerde tek bir eşik seçmek yerine önce ölçüm farkını gidermeyi düşün.',
                      'The candidate made more errors on fresh examples. Consider calibrating the two instruments before choosing a shared threshold.',
                    )}
          </p>
          {decision !== null && (
            <p>
              <strong>
                {t('Seçimin', 'Your choice')} · {decision ? threshold : 15} mm.
              </strong>{' '}
              {decision && candidate.test < old.test
                ? t(
                    'Bu seçim ikinci ölçerde daha çok hata bırakıyor.',
                    'This choice leaves more errors on the second instrument.',
                  )
                : t(
                    'Bu on sonuç daha geniş bir dağılımı temsil etmeyebilir.',
                    'These ten results may not represent the wider distribution.',
                  )}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
function Experiment({ page, t }: LabProps) {
  return page === 'sort' ? <Sort t={t} /> : page === 'recursive' ? <Loop t={t} /> : <Review t={t} />
}
start('rsi', lesson, Experiment)
