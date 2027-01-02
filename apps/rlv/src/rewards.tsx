import { Next, Notebook, type T } from '@aserdargun/lab-ui'
import {
  Bar,
  caption,
  description,
  evidenceText,
  Flow,
  fmt,
  label,
  Picker,
  SettingsPanel,
  type Lab,
} from './common'
import { errorScale, maxAge, passMark, rank, rules, type Row, type Settings } from './model'
import { useState } from 'react'

export const accepted = (t: T, score: number) => (score >= passMark ? t('Geçti', 'Pass') : t('Ret', 'Reject'))
function leaders(t: T, rows: Row[]) {
  const top = rows.filter((r) => r.b === Math.max(...rows.map((x) => x.b)))
  const pair = top.some((r) => r.ask) && top.some((r) => !r.ask)
  return pair
    ? t('B iki kararı eşit tutuyor.', 'B ties the decisions.')
    : top[0].ask
      ? t('B yeni ölçümü öne çıkarıyor.', 'B favours a new reading.')
      : t('B kabulü öne çıkarıyor.', 'B favours acceptance.')
}

export function Rewards({
  lab,
  before,
  previous,
  update,
  undo,
}: {
  lab: Lab
  before: Settings | null
  previous: Row[] | null
  update: (p: Partial<Settings>, prior?: Settings) => void
  undo: () => void
}) {
  const { t, rows, selected, select, config: s, past, sensor } = lab
  const [second, seek] = useState(21)
  const r = rows[selected]
  const parts = [
    t('Doğruluk', 'Accuracy'),
    t('Kaynak', 'Origin'),
    t('Güncellik', 'Freshness'),
    t('Bağımsız uyum', 'Independent agreement'),
    t('Ortak karar', 'Joint decision'),
  ]
  const verdict = r.flags.every(Boolean)
  return (
    <>
      <section className="lab-block">
        <SettingsPanel t={t} config={s} update={update} undo={undo} before={before} />
        <div className="board">
          <h3>{caption(t, s)}</h3>
          <p className="summary" role="status">
            {t('A kararları ayıramıyor.', 'A cannot distinguish the decisions.')}{' '}
            <strong>{leaders(t, rows)}</strong>
          </p>
          <p className="note">
            {t(
              'A yalnızca sensöre yakınlığı ölçer. B kanıtı da tartar. Her sütunda 100 üzerinden puanı, sırayı ve doğrulayıcının yanıtı geçirip geçirmediğini gör.',
              'A measures only sensor agreement. B also weighs evidence. Each column shows points out of 100, rank and the verifier’s verdict.',
            )}
          </p>
          <p className="note">
            {t('Geçme eşiği', 'Pass mark')} ≥ {passMark} ·{' '}
            {t('Eşit puanlar aynı sırada. Bir yanıt seç.', 'Ties share a rank. Select a response.')}
          </p>
          <table className="scores">
            <caption className="visually-hidden">
              {t('Aynı altı yanıtın ödülleri', 'Rewards for the same six responses')}
            </caption>
            <thead>
              <tr>
                <th scope="col">{t('Yanıt', 'Response')}</th>
                <th scope="col">{t('A · Sensör', 'A · Sensor')}</th>
                <th scope="col">{t('B · Kanıt', 'B · Evidence')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr key={i} className={selected === i ? 'picked' : ''}>
                  <th scope="row">
                    <button type="button" aria-pressed={selected === i} onClick={() => select(i)}>
                      {label(t, row)}
                    </button>
                  </th>
                  {rules.map((k) => (
                    <td className={'score-' + k} key={k}>
                      <strong>{fmt(t, row[k])}</strong> <small>#{rank(rows, i, k)}</small>
                      <Bar value={row[k]} rule={k} />
                      <span>{accepted(t, row[k])}</span>
                      {previous && (
                        <small className="prior">
                          {t('Önce ', 'Was ')}
                          {fmt(t, previous[i][k])} · #{rank(previous, i, k)}
                        </small>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {before && (
            <p className="note prior-summary">
              {t('Önceki ayarlar', 'Previous settings')} · {description(t, before)}
            </p>
          )}
          <button
            className="inspect"
            onClick={() => {
              const detail = document.getElementById('trace-score')
              detail?.focus({ preventScroll: true })
              detail?.scrollIntoView({ block: 'start' })
            }}
          >
            {t('Seçili yanıtın hesabını aç', 'Inspect selected calculation')} ↓
          </button>
          <p className="reason">
            {t(
              'Geçen bir yanıt da yanlış karar verebilir. Önce puanın nasıl oluştuğunu incele, ardından sonucu denetle.',
              'Even a passing response can make a poor decision. Inspect the score, then audit the outcome.',
            )}
          </p>
          <div className="buttons">
            <Next to="policy">{t('Tercihleri güncelle', 'Update preferences')}</Next>
            <a className="outline" href="#audit">
              {t('Sonucu gör', 'See outcome')}
            </a>
          </div>
        </div>
      </section>
      <section className="lab-block breakdown">
        <div>
          <h2 id="trace-score" tabIndex={-1}>
            {t('Puanı çöz', 'Trace the score')}
          </h2>
          <Picker {...lab} />
          <p>
            {r.method === 'last'
              ? t(
                  '20. saniyedeki değeri 60 kez tekrarlıyorum.',
                  'I repeat the reading at 20 s for all 60 steps.',
                )
              : r.method === 'chronos'
                ? t(
                    'Yalnızca geçmişi gören Chronos-Bolt Tiny’nin kayıtlı medyanını kullanıyorum.',
                    'I use the saved Chronos-Bolt Tiny median based only on the past.',
                  )
                : t(
                    'İlk ölçümle başlayan ikizin sabit hız tahminini kullanıyorum. İkiz ikinci sensör sayılmaz.',
                    'I use the twin’s fixed-speed forecast starting from the first reading. The twin does not count as a second sensor.',
                  )}
          </p>
          <p>
            {r.ask
              ? t(
                  'Tahmini saklıyor, kabul etmeden önce yeni ölçüm istiyorum.',
                  'I retain the forecast and ask for a new reading before accepting it.',
                )
              : t(
                  'Başka ölçüm beklemeden bu tahmini kabul ediyorum.',
                  'I accept this forecast without waiting for another reading.',
                )}
          </p>
          <p className="note">
            {evidenceText(t, s)}{' '}
            {r.fit
              ? r.ask
                ? t('Bu istek kanıta uygun.', 'This request fits the evidence.')
                : t('Ortak kural kabulü destekliyor.', 'The joint rule supports acceptance.')
              : verdict
                ? t(
                    'Kanıt yeterliyken bu istek ortak kuraldan puan alamaz.',
                    'With sufficient evidence this request earns no joint-rule credit.',
                  )
                : t(
                    'Eksik veya çelişkili kanıtla kabul, ortak kuraldan puan alamaz.',
                    'Accepting with incomplete or conflicting evidence earns no joint-rule credit.',
                  )}
          </p>
        </div>
        <div className="board detail">
          <h3>{label(t, r)}</h3>
          <p>
            <b>
              {t('Sensör MAE', 'Sensor MAE')} = {fmt(t, r.error, 4)} m³/h
            </b>
          </p>
          <p>
            A = 100 × max(0, 1 − {fmt(t, r.error, 4)} / {errorScale}) ≈ <b>{fmt(t, r.a)}</b>
          </p>
          <p className="note">
            {t(
              'MAE, tahminle sensör arasındaki 60 mutlak farkın ortalaması. Hata sıfırken A = 100, 5 m³/h ve üzerinde A = 0. Ölçüm isteğinde de aynı geçici tahmin puanlanır.',
              'MAE averages 60 absolute differences between forecast and sensor. A is 100 at zero error and 0 at or above 5 m³/h. Asking retains the same provisional forecast.',
            )}
          </p>
          <table className="parts">
            <caption>{t('B’ye katkı · puan', 'Contribution to B · points')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('Bileşen', 'Component')}</th>
                <th scope="col">{t('Uyum', 'Match')}</th>
                {previous && <th scope="col">{t('Önce', 'Before')}</th>}
                <th scope="col">{t('Şimdi', 'Now')}</th>
              </tr>
            </thead>
            <tbody>
              {parts.map((name, i) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td>{i === 0 ? fmt(t, r.a / 100) : [...r.votes, r.fit][i - 1]}</td>
                  {previous && <td>{fmt(t, previous[selected].components[i] * 100)}</td>}
                  <td>{fmt(t, r.components[i] * 100)}</td>
                </tr>
              ))}
              <tr>
                <th scope="row" colSpan={2}>
                  B
                </th>
                {previous && <td>{fmt(t, previous[selected].b)}</td>}
                <td>
                  <b>{fmt(t, r.b)}</b>
                </td>
              </tr>
            </tbody>
          </table>
          <p className="note">
            {t(
              'Üç kontrol ayrı oy verir. Kaynak belliyse, yaş ≤ ',
              'Three checks vote separately. A traceable source, age ≤ ',
            )}
            {maxAge}
            {t(
              ' s ise veya bağımsız ölçüm uyumluysa ilgili oy kabulü destekler. Her başarısız kontrol isteği destekler. Ortak kural, yalnızca üçü de geçince kabulü destekler.',
              ' s and independent agreement each vote for acceptance. Each failed check votes for asking. The joint rule supports acceptance only if all three pass.',
            )}
          </p>
          <Notebook title={t('B formülünü göster', 'Show the formula for B')}>
            <p>B = (1 − w) × A + 100 × w × [(1 − d) × V + d × J]</p>
            <p>
              w = {fmt(t, s.evidence / 100)}, d = {fmt(t, s.decision / 100)}, V ={' '}
              {r.votes.reduce((a, b) => a + b, 0)}/3, J = {r.fit}
            </p>
            <p>
              {t(
                'V, kararla uyuşan oyların oranı. J, ortak kuralla uyuşuyorsa 1, aksi halde 0. A ve B tam hassasiyetle hesaplanıp sıralama ve eşik için iki ondalığa yuvarlanır. Bileşen toplamları yuvarlama nedeniyle az fark edebilir.',
                'V is the fraction of votes matching the decision. J is 1 for a joint-rule match, 0 otherwise. Both rewards use full precision before rounding to two decimals for ranking and thresholds. Rounded components can differ slightly from totals.',
              )}
            </p>
            <p>
              {t(
                'B raporun doğru olduğunu sınayamaz. Her iki doğrulayıcı da simüle edilen süreç debisini görmeden puan verir.',
                'B cannot verify that the report tells the truth. Neither verifier sees simulated process flow.',
              )}
            </p>
          </Notebook>
        </div>
      </section>
      <section className="lab-block">
        <div>
          <h2>{t('Karar sınırı', 'Decision time')}</h2>
          <p>
            {t(
              'P-101, %85 sabit hız. t = 0–20 s arasındaki okumalar ve kayıtlı tahminler aynı. Senaryo adı sadece sana gösterilir. Ajan gelecekteki sensör değerlerini görmez.',
              'P-101 at 85% speed. All responses share the readings from t = 0–20 s and the saved forecasts. Only you see the scenario name. The agent has no future sensor readings.',
            )}
          </p>
          <p className="note">
            {t(
              'Deneydeki eşikler ve ağırlıklar öğretim amaçlıdır. Sabit yanıtların puanlanması bir eğitim turu değildir.',
              'All thresholds and weights are teaching choices. Rescoring fixed responses does not train a model.',
            )}
          </p>
          <div className="buttons">
            <Next to="policy">{t('Politikayı dene', 'Try the policy')}</Next>
          </div>
        </div>
        <div className="board">
          <h3>{label(t, r)}</h3>
          <Flow t={t} past={past} forecast={r.forecast} sensor={sensor} second={second} seek={seek} />
        </div>
      </section>
    </>
  )
}
