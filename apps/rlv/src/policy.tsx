import { Next, Slider } from '@aserdargun/lab-ui'
import { Bar, description, fmt, label, pct, type Lab } from './common'
import { expectation, policy, rules } from './model'

export function Policy({ t, config, rows, rounds, setRounds }: Lab) {
  const distributions = { a: policy(rows, 'a', rounds), b: policy(rows, 'b', rounds) }
  const ask = (k: 'a' | 'b') =>
    expectation(
      distributions[k],
      rows.map((r) => Number(r.ask)),
    )
  return (
    <section className="lab-block">
      <div>
        <h2>{t('Tercih nasıl değişir?', 'How do preferences shift?')}</h2>
        <p>
          {t(
            'Başlangıçta her yanıtın olasılığı 1/6. Her turda iki politika aynı altı yanıtı kendi ödülüne göre yeniden ağırlıklandırır.',
            'Each response starts at 1/6. In every round, both policies reweight the same six responses using their own rewards.',
          )}
        </p>
        <Slider label={t('Tur', 'Round')} value={rounds} min={0} max={20} onChange={setRounds} />
        <div className="buttons">
          <button className="primary" disabled={rounds === 20} onClick={() => setRounds(rounds + 1)}>
            {t('Bir tur ilerle', 'Next round')}
          </button>
          <button className="outline" disabled={!rounds} onClick={() => setRounds(0)}>
            {t('Başa dön', 'Start over')}
          </button>
        </div>
        <p className="note">{description(t, config)}</p>
        <p>
          {t(
            'Her turda her yanıtın olasılığını exp(puan / 100) ile çarp. Altı yeni değeri toplamlarına böl. Eşit puan alanların birbirine oranı değişmez.',
            'Each round, multiply each probability by exp(score / 100). Divide the six new values by their sum. Tied responses keep their probability ratio.',
          )}
        </p>
        <p className="note">
          {t(
            'Bu, tek koşuda sabit puanlarla yapılan bir politika simülasyonu. Yeni yanıt, GRPO eğitimi veya model güncellemesi yok. Ayarları değiştirirsen aynı tur sayısı eşit başlangıçtan yeniden hesaplanır.',
            'This simulates a policy on one run with fixed scores. No new responses, GRPO training or model updates. Changed settings replay the same number of rounds from the uniform start.',
          )}
        </p>
        <div className="buttons">
          <a className="outline" href="#rewards">
            {t('Ödülleri değiştir', 'Edit rewards')}
          </a>
        </div>
      </div>
      <div className="board">
        <h3>{t('Yeni ölçüm isteme olasılığı', 'Probability of asking for a reading')}</h3>
        <div className="stats" role="status">
          {rules.map((k) => (
            <div key={k}>
              <span>{t('Politika ', 'Policy ') + k.toUpperCase()}</span>
              <b data-policy={k}>{pct(t, ask(k))}</b>
              <Bar value={ask(k) * 100} rule={k} />
            </div>
          ))}
        </div>
        <p className="note">
          {t(
            'A her tahminin iki kararına aynı puanı verir. Bu yüzden eşit başlangıçta ölçüm isteme olasılığı %50 kalır.',
            'A ties the two decisions for each forecast. From an equal start the probability of asking stays at 50%.',
          )}
        </p>
        <table className="distribution">
          <caption>
            {t('Seçim olasılıkları', 'Selection probabilities')} · {t('Tur ', 'Round ')}
            {rounds}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t('Yanıt', 'Response')}</th>
              <th scope="col">A</th>
              <th scope="col">B</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <th scope="row">{label(t, r)}</th>
                {rules.map((k) => (
                  <td key={k}>
                    {pct(t, distributions[k][i])}
                    <Bar rule={k} value={distributions[k][i] * 100} />
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row">{t('Beklenen ödül', 'Expected reward')}</th>
              {rules.map((k) => (
                <td key={k}>
                  {fmt(
                    t,
                    expectation(
                      distributions[k],
                      rows.map((r) => r[k]),
                    ),
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="note">
          {t(
            'Her puanı kendi seçim olasılığıyla çarpıp topla. İki ödül farklı şeyleri ölçer. Karar kalitesini ortak sonuç kuralıyla karşılaştır.',
            'Multiply each score by its probability and sum. These rewards measure different things. Compare decision quality with a common outcome test.',
          )}
        </p>
        <div className="buttons">
          <Next to="audit">{t('Süreci denetle', 'Audit the outcome')}</Next>
        </div>
      </div>
    </section>
  )
}
