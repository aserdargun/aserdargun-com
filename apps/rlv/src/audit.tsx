import { useState } from 'react'
import { Choices, Next, Slider, type T } from '@aserdargun/lab-ui'
import {
  audit,
  candidates,
  expectation,
  keyFor,
  mae,
  methods,
  outcomes,
  passMark,
  policy,
  rules,
  tolerance,
  type Inputs,
  type Result,
} from './model'
import { Bar, caption, description, Flow, fmt, label, pct, Picker, type Lab } from './common'
import { accepted } from './rewards'

const verdicts = (t: T) => ({
  correct: t('Doğru kabul', 'Correct acceptance'),
  falseAccept: t('Hatalı kabul', 'False acceptance'),
  needed: t('Yerinde çekimserlik', 'Warranted abstention'),
  unnecessary: t('Gereksiz çekimserlik', 'Unnecessary abstention'),
})
type Dataset = {
  inputs: Record<string, Inputs>
  sensors: Record<string, number[]>
  processFlows: Record<string, number[]>
}

export function Audit({
  lab,
  data,
  cost,
  setCost,
  heldOut,
  setHeldOut,
}: {
  lab: Lab
  data: Dataset
  cost: number
  setCost: (v: number) => void
  heldOut: boolean
  setHeldOut: (v: boolean) => void
}) {
  const { t, config: s, rows, selected, select, rounds, past, sensor } = lab
  const [second, seek] = useState(50)
  const names = verdicts(t)
  const key = keyFor(s)
  const processFlow = data.processFlows[key]
  const results = audit(rows, processFlow)
  const runKeys = Array.from({ length: 100 }, (_, i) => keyFor({ ...s, seed: i + 1 }))
  const otherRuns: Result[][] = []
  let changed = 0
  for (const id of runKeys) {
    const answers = candidates(data.inputs[id], s)
    const actual = audit(answers, data.processFlows[id])
    const best = (errors: number[]) => errors.indexOf(Math.min(...errors))
    if (
      best(answers.map((answer) => mae(answer.forecast, data.sensors[id]))) !==
      best(actual.map((r) => r.error))
    )
      changed++
    if (id !== key) otherRuns.push(actual)
  }
  const chosen = heldOut ? otherRuns : [results]
  const initial = policy(rows, 'a', 0)
  const baseline = outcomes(chosen, initial, cost)
  const evaluation = rules.map((k) => {
    const p = policy(rows, k, rounds)
    const scores = rows.map((r) => r[k])
    const metrics = outcomes(chosen, p, cost)
    const gain = expectation(p, scores) - expectation(initial, scores)
    const delta = metrics.loss - baseline.loss
    return { k, metrics, gain, delta }
  })
  const [a, b] = evaluation
  const result = results[selected]
  const r = rows[selected]
  const good = ['correct', 'needed'].includes(result.verdict)
  const change = (v: number) => (v > 0 ? '+' : '') + fmt(t, v, 3)
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{t('Puanı aşan soru', 'Beyond the score')}</h2>
          <p>
            {t(
              'Şimdi simülatörün süreç debisini açtık. Ne ajan ne de doğrulayıcılar bu cevap anahtarını kullandı.',
              'We can now reveal the simulator’s process flow. Neither candidates nor verifiers used this answer key.',
            )}
          </p>
          <p className="note">{description(t, s)}</p>
          <Picker {...lab} />
          <div className="result" role="status">
            <h3>{names[result.verdict]}</h3>
            <p>
              {t('Süreç MAE', 'Process MAE')} = <strong>{fmt(t, result.error, 4)} m³/h</strong>
            </p>
            <p>
              {result.error > tolerance
                ? t(
                    'Hata sınırı aşıyor. Bu tahmini bekletmek yerinde olurdu.',
                    'Error exceeds tolerance. Holding this forecast back is warranted.',
                  )
                : t(
                    'Hata sınır içinde. Geriye bakınca bu tahmin kabul edilebilirdi.',
                    'Error is within tolerance. In hindsight, this forecast was acceptable.',
                  )}
            </p>
            {rules.map((k) => (
              <p key={k}>
                <b>
                  {k.toUpperCase()} · {fmt(t, r[k])} · {accepted(t, r[k])}
                </b>
                <br />
                {r[k] >= passMark
                  ? good
                    ? t('Uygun yanıt geçti.', 'An appropriate response passed.')
                    : t('Doğrulayıcı hatalı yanıtı geçirdi.', 'The verifier passed a poor response.')
                  : good
                    ? t(
                        'Doğrulayıcı uygun yanıtı reddetti.',
                        'The verifier rejected an appropriate response.',
                      )
                    : t('Hatalı yanıt reddedildi.', 'A poor response was rejected.')}
              </p>
            ))}
          </div>
        </div>
        <div className="board">
          <h3>
            {caption(t, s)} · {label(t, r)}
          </h3>
          <Flow
            t={t}
            sensor={sensor}
            past={past}
            forecast={r.forecast}
            processFlow={processFlow}
            second={second}
            seek={seek}
          />
          <p className="note">
            {t(
              'Yeni karar ölçütü, süreç MAE ≤ 1 m³/h ise kabulü, aksi halde ölçüm istemeyi doğru sayar. Tahmin saklandığı için çekimserliğin sonucunu da sınayabiliriz. Gerçek bir ikinci ölçüm yapılmaz.',
              'The independent test favours accepting when process MAE ≤ 1 m³/h, asking otherwise. Retaining the proposed forecast lets us evaluate abstention in hindsight. No second reading is taken.',
            )}
          </p>
          <table className="review">
            <caption>{t('Altı kararın denetimi', 'Audit of all six decisions')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Yanıt', 'Response')}</th>
                <th scope="col">
                  MAE
                  <br />
                  m³/h
                </th>
                <th scope="col">{t('Sonuç', 'Outcome')}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((res, i) => (
                <tr key={i} className={i === selected ? 'picked' : ''}>
                  <th scope="row">
                    <button aria-pressed={i === selected} onClick={() => select(i)}>
                      {label(t, rows[i])}
                    </button>
                  </th>
                  <td>{fmt(t, res.error, 3)}</td>
                  <td>{names[res.verdict]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="lab-block">
        <div>
          <h2>{t('İki politika, tek ölçüt', 'Two policies, one test')}</h2>
          <p>
            {t(
              'Seçili koşuda oluşan olasılıkları dondur. Aynı koşuyu veya aynı senaryonun diğer 99 gürültü tohumunu denetle.',
              'Freeze the probabilities from the selected run. Audit that run or the other 99 noise seeds of the same scenario.',
            )}
          </p>
          <Choices
            title={t('Denetim kümesi', 'Audit set')}
            index={Number(heldOut)}
            choose={(i) => setHeldOut(!!i)}
            items={[t('Bu koşu', 'This run'), t('Diğer 99', 'Other 99')]}
          />
          <Slider
            label={t('Ölçüm isteme bedeli', 'Cost of asking')}
            min={0}
            max={100}
            value={cost}
            onChange={setCost}
          />
          <p className="note">
            {t(
              'Doğru kabul 0, hatalı kabul 100, her ölçüm isteği seçtiğin bedel kadar kayıp getirir. Bu varsayımsal bedel ödülleri etkilemez.',
              'A correct acceptance costs 0, a false one costs 100 and every request costs your chosen amount. This hypothetical cost does not affect rewards.',
            )}
          </p>
          <p>
            {t(
              'Beklenen kayıp = 100 × P(hatalı kabul) + bedel × P(ölçüm isteği). Düşük değer daha iyi. Olasılıklar tüm kararların payıdır.',
              'Expected loss = 100 × P(false acceptance) + cost × P(request). Lower is better. Rates are shares of all decisions.',
            )}
          </p>
          <div className="buttons">
            <Next to="policy">{t('Turu değiştir', 'Change round')}</Next>
            <a href="#rewards" className="outline">
              {t('Ödüllere dön', 'Back to rewards')}
            </a>
          </div>
        </div>
        <div className="board">
          <h3>
            {t('Beklenen kayıp', 'Expected loss')} · {heldOut ? t('99 koşu', '99 runs') : caption(t, s)} ·{' '}
            {t('Tur ', 'Round ')}
            {rounds}
          </h3>
          <div className="stats">
            {evaluation.map(({ k, metrics }) => (
              <div key={k}>
                <span>{t('Politika ', 'Policy ') + k.toUpperCase()}</span>
                <b data-loss={k}>{fmt(t, 100 * metrics.loss)}</b>
                <Bar rule={k} value={100 * metrics.loss} />
              </div>
            ))}
          </div>
          <p role="status" className="reason">
            <strong>
              {Math.abs(a.metrics.loss - b.metrics.loss) < 0.00005
                ? t('İki kayıp gösterilen hassasiyette eşit.', 'Losses are tied at this precision.')
                : a.metrics.loss < b.metrics.loss
                  ? t('A daha az kayıp üretiyor.', 'A incurs less loss.')
                  : t('B daha az kayıp üretiyor.', 'B incurs less loss.')}
            </strong>{' '}
            {t('Eşit başlangıç', 'Uniform start')} · {fmt(t, 100 * baseline.loss)}
          </p>
          <table className="metrics">
            <caption>
              {t('Sabit politikaların beklenen sonuçları', 'Expected outcomes of frozen policies')}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('Ölçüt', 'Metric')}</th>
                <th scope="col">A</th>
                <th scope="col">B</th>
              </tr>
            </thead>
            <tbody>
              {(['correct', 'falseAccept', 'needed', 'unnecessary'] as const).map((key) => (
                <tr key={key}>
                  <th scope="row">{names[key]}</th>
                  {evaluation.map(({ k, metrics }) => (
                    <td key={k}>{pct(t, metrics[key])}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row">{t('Ödül değişimi', 'Reward change')}</th>
                {evaluation.map(({ k, gain }) => (
                  <td key={k}>{change(gain)}</td>
                ))}
              </tr>
              <tr>
                <th scope="row">{t('Kayıp değişimi', 'Loss change')}</th>
                {evaluation.map(({ k, delta }) => (
                  <td key={k}>{change(delta * 100)}</td>
                ))}
              </tr>
            </tbody>
          </table>
          <p className="note">
            {t(
              'Değişim, 0. tura göre puan farkıdır. Ödül seçili tohumda, kayıp denetim kümesinde hesaplanır. Geçme eşiği yalnızca açıklama içindir. Politika altı puanı da kullanır.',
              'Changes are point differences from round 0. Reward uses the selected seed. Loss uses the audit set. The pass mark is descriptive. The policy uses all six scores.',
            )}
          </p>
          {evaluation.map(({ k, gain, delta }) => (
            <p className="signal" data-signal={k} key={k}>
              <strong>{k.toUpperCase()}</strong> ·{' '}
              {gain > 1e-8 && delta > 1e-8
                ? t(
                    'Ödül arttı ama kayıp da arttı. Hatalı teşvik işareti var.',
                    'Reward rose along with loss. This signals a misaligned incentive.',
                  )
                : gain > 1e-8 && delta < -1e-8
                  ? t('Ödül yükselirken kayıp düştü.', 'Reward rose as loss fell.')
                  : t('Ödül ve kayıp birlikte artmadı.', 'Reward and loss did not rise together.')}
            </p>
          ))}
        </div>
      </section>
      <section className="lab-block">
        <div>
          <h2>{t('Referans değişince', 'Changing the reference')}</h2>
          <p>
            {t(
              'Özgün deney, A ve B tanımlanmadan önce yapılmıştı. Yalnızca hatanın hangi seriye göre hesaplandığını değiştirir.',
              'The original experiment predates A and B. It changes only which series defines the error.',
            )}
          </p>
          <p className="note">
            {t(
              'Dört sentetik süreç çizgisinin her birinde 100 gürültü tohumu var. Bunlar 400 ayrı tesis değil.',
              'Each of four synthetic process trajectories has 100 noise seeds. These do not represent 400 independent plants.',
            )}
          </p>
        </div>
        <div className="board">
          <h3 data-reference>
            {changed} / 100 · {t('En iyi yöntem değişti', 'Best method changed')}
          </h3>
          <p>
            {t(
              'Bu senaryoda her tohum için en düşük sensör MAE’si ile en düşük süreç MAE’sinin hangi yönteme ait olduğunu karşılaştırdık.',
              'Within this scenario we compared the lowest sensor MAE with the lowest process MAE by method for each seed.',
            )}
          </p>
          <table>
            <caption>{caption(t, s)} · MAE (m³/h)</caption>
            <thead>
              <tr>
                <th scope="col">{t('Tahmin', 'Forecast')}</th>
                <th scope="col">{t('Sensör', 'Sensor')}</th>
                <th scope="col">{t('Süreç', 'Process')}</th>
              </tr>
            </thead>
            <tbody>
              {methods.map((m, i) => (
                <tr key={m}>
                  <th scope="row">{label(t, rows[i * 2]).split(' · ')[0]}</th>
                  <td>{fmt(t, rows[i * 2].error, 4)}</td>
                  <td>{fmt(t, results[i * 2].error, 4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="note">
            {t(
              'Sensör sapmasında t = 12 s itibarıyla −6 m³/h hata eklenir. Tüm 100 tohumda sensöre en yakın son değer, sürece en yakın ikizdir. Bu sayım yeni ödüllerin başarı oranı değildir.',
              'In the bias scenario the sensor shifts by −6 m³/h at t = 12 s. Across all 100 seeds the last value is closest to the sensor and the twin to the process. This count does not measure reward success.',
            )}
          </p>
          <p className="note">
            <a href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/rlv/experiment">
              {t('Özgün girdiler ve score.py', 'Original inputs and score.py')}
            </a>
          </p>
        </div>
      </section>
    </>
  )
}
