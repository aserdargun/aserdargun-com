import { useState } from 'react'
import { ArrowRight, ChevronsRight, RotateCcw, Undo2 } from 'lucide-react'
import { Notebook, Slider, type T } from '@aserdargun/lab-ui'
import { mazes, race, score, trials } from './model'

type Log = ReturnType<typeof race>
function leader(log: Log, round: number) {
  return log[Math.min(round, log.length) - 1]?.leader ?? 'A'
}

const seeds = 100
function tally() {
  const counts = [0, 0, 0]
  for (let seed = 1; seed <= seeds; seed++) {
    const difference = score(leader(race(seed, true), trials)) - score(leader(race(seed, false), trials))
    counts[1 + Math.sign(difference)]++
  }
  return counts
}

function Move({ log, index, t }: { log: Log; index: number; t: T }) {
  const entry = log[index]
  if (!entry) return <td>{t('Bitti', 'Done')}</td>
  return (
    <td>
      {entry.parent} → {entry.candidate}
      {entry.reason === 'repeat' ? ' *' : ''}
      <strong>
        {score(entry.leader)}/{mazes.length}
      </strong>
    </td>
  )
}

export function Selection({ t }: { t: T }) {
  const [seed, setSeed] = useState(16)
  const [round, advance] = useState(0)
  const [totals, report] = useState<number[]>()
  const logs = [race(seed, false), race(seed, true)]
  const last = Math.max(...logs.map((log) => log.length))
  const labels = [t('Lider', 'Leader'), t('Arşiv', 'Archive')]
  const diff = score(leader(logs[1], round)) - score(leader(logs[0], round))
  const restart = (value: number) => {
    setSeed(value)
    advance(0)
  }
  const done = round === last
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{t('Hep lideri mi seçmeli?', 'Always pick the leader?')}</h2>
          <p>
            {t(
              'İki yöntem de A’dan başlar. İlki her turda en iyi sürümü seçer. İkincisi arşivden ağırlıklı kura çeker. Her birine en fazla sekiz değişiklik hakkı ver.',
              'Both start from A. One always picks the highest scorer. The other draws from the archive using weighted probabilities. Give each up to eight changes.',
            )}
          </p>
          <Slider
            label={t('Deneme numarası', 'Run number')}
            min={1}
            max={seeds}
            value={seed}
            onChange={restart}
          />
          <p className="note">
            {t(
              'Aynı numara aynı seçimleri üretir. Önce 16’yı bitir. Sonra 11 ve 1 ile karşılaştır.',
              'The same number replays the same choices. Finish 16 first. Then compare 11 and 1.',
            )}
          </p>
          <div className="buttons">
            <button className="primary" disabled={done} onClick={() => advance(round + 1)}>
              {t('Bir tur ilerle', 'Next round')}
              <ArrowRight />
            </button>
            <button className="outline" disabled={done} onClick={() => advance(last)}>
              {t('Tamamla', 'Finish')}
              <ChevronsRight />
            </button>
            <button className="outline" disabled={round === 0} onClick={() => advance(round - 1)}>
              <Undo2 />
              {t('Geri al', 'Undo')}
            </button>
            <button className="outline" onClick={() => advance(0)}>
              <RotateCcw />
              {t('Sıfırla', 'Reset')}
            </button>
          </div>
          <p className="note">
            {t(
              'Numara değişince yeni bir koşu başlar. Tam puana ulaşan yöntem durur.',
              'Changing the number restarts the run. Each method stops at a perfect score.',
            )}
          </p>
          <button className="outline" onClick={() => report(tally())}>
            {t('100 denemeyi karşılaştır', 'Compare 100 runs')}
          </button>
          <div aria-live="polite">
            {totals && (
              <div className="summary">
                <p>{t('Son puana göre 100 deneme', 'Final scores across 100 runs')}</p>
                <div className="stats">
                  {[labels[0], t('Eşit', 'Tie'), labels[1]].map((label, i) => (
                    <div key={label}>
                      <span>{label}</span>
                      <b>{totals[i]}</b>
                    </div>
                  ))}
                </div>
                <p className="note">
                  {t(
                    'Aynı altı labirenti 100 farklı seçim dizisiyle oynattık. Burada saydığımız şey galibiyetler ve beraberlikler. Yeni görevlerde başarıyı ölçmedik.',
                    'We played the same six mazes with 100 sequences of choices. These are wins and ties. Success on new tasks remains unmeasured.',
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
        <div className="board">
          <div role="status" aria-atomic="true">
            <h3>
              {t('Tur', 'Round')} {round} / {trials} · {t('En iyi puan', 'Best score')}
            </h3>
            {logs.map((log, i) => {
              const id = leader(log, round)
              return (
                <div key={i} className="meter">
                  <div className="readout">
                    <b>
                      {labels[i]} · {id}
                    </b>
                    <strong>
                      {score(id)} / {mazes.length}
                    </strong>
                  </div>
                  <div className="score-bar">
                    <span style={{ width: (score(id) * 100) / mazes.length + '%' }} />
                  </div>
                </div>
              )
            })}
            <p className="reason">
              {!round
                ? t(
                    'İlk seçim her iki yöntemde de A. Yeni sürüm hangisi olacak?',
                    'Both start with A. Which version will appear first?',
                  )
                : diff > 0
                  ? t(
                      'Arşiv önde. Tabloyu izle. Hangi eski sürümden yeni bir yol açıldı?',
                      'The archive leads. Which earlier version opened a new path in the table?',
                    )
                  : diff < 0
                    ? t(
                        'Lideri seçmek önde. Sınırlı sürede eski dalları denemenin de bir maliyeti var.',
                        'Picking the leader is ahead. Revisiting older branches can cost trials on a short budget.',
                      )
                    : t(
                        'Puanlar eşit. Aynı sonuca farklı yollarla ulaşmış olabilirler.',
                        'Scores are tied. The methods may have taken different paths.',
                      )}
              {done &&
                ' ' +
                  t(
                    'Başka bir deneme numarasıyla sonucu sına.',
                    'Test the result with a different run number.',
                  )}
            </p>
          </div>
          {round > 0 && (
            <>
              <table className="history">
                <caption>
                  {t(
                    'Ebeveyn → aday ve o ana kadarki en iyi puan',
                    'Parent → candidate and best score so far',
                  )}
                </caption>
                <thead>
                  <tr>
                    <th>{t('Tur', 'Round')}</th>
                    <th>{labels[0]}</th>
                    <th>{labels[1]}</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: round }, (_, i) => (
                    <tr key={i}>
                      <th scope="row">{i + 1}</th>
                      {logs.map((log, j) => (
                        <Move key={j} log={log} index={i} t={t} />
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="note">
                {t(
                  '* Bu sürüm daha önce denenmişti. Tekrarlar da bir hak harcar.',
                  '* Previously tested version. Repeats also spend one trial.',
                )}
              </p>
            </>
          )}
        </div>
      </section>
      <Notebook title={t('İki yöntemi nasıl karşılaştırıyoruz?', 'How do we compare the two methods?')}>
        <p>
          {t(
            'Her iki yöntem de aynı labirentleri, araçları ve tur başına aynı iki rastgele sayıyı kullanır. Arşiv yöntemi ilk sayıyla sürüm ağacındaki ağırlıklara göre ebeveyn seçer. Lider yöntemi ilk sayıyı yok sayar. Eşit puanda arşive en son eklenen en iyi sürümü seçer.',
            'Both methods use the same mazes, tools and pair of random numbers per round. The archive method uses the first number with the weights in the version tree. The leader method ignores it, taking the most recently archived top scorer in a tie.',
          )}
        </p>
        <p>
          {t(
            'İkinci sayı, tek bir araç ekleyerek veya çıkararak ulaşılabilen sürümlerden birini eşit olasılıkla seçer. Geri dönmek için iz kaydı şarttır. Aynı sürüm yeniden çıkarsa arşiv büyümez. Sıralama son puana göredir. Tam puanı daha erken bulmak eşitliği bozmaz.',
            'The second number chooses uniformly among versions one tool addition or removal away. Backtracking requires a trail. Duplicate versions do not grow the archive. Final scores determine wins. Reaching a perfect score earlier does not break a tie.',
          )}
        </p>
        <p>
          {t(
            'Makalede adayları kodlama ajanları yazar. Bu deneyde yalnız altı hazır sürüm arasında geçiş yapılır ve tur başına tek ebeveyn seçilir. Sonuç, bu küçük arama alanına ve bütçeye bağlıdır.',
            'In the paper coding agents implement changes. Here we only move between six predefined versions and draw one parent per round. The outcome depends on this small search space and budget.',
          )}
        </p>
      </Notebook>
    </>
  )
}
