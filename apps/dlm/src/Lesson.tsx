import { ArrowUpRight } from 'lucide-react'
import { action, conflictName, fieldName, method, pairText, percent, type Language, type T } from './copy'
import { assess, measure, weights, type Frame, type Prompt } from './experiment'
import { papers } from './research'

type LessonProps = { t: T; left: Frame[]; right: Frame[]; prompt: Prompt }

function Steps({ t, trace, masked, prompt }: { t: T; trace: Frame[]; masked: boolean; prompt: Prompt }) {
  return (
    <section>
      <h3>{method(t, masked)}</h3>
      {trace.slice(1).map((frame, index) => {
        const before = trace[index].pair
        const { conflicts } = assess(frame.pair, prompt)
        return (
          <div className="round" key={index}>
            <h4>
              {t('Kare ', 'Frame ')}
              {index + 1} · {action(t, frame, before)}
            </h4>
            {frame.cleared ? (
              <p>
                {t(
                  'İki alan birlikte hiçbir kayda uymadı. Seçtiğin alan silindi. Bu karede puanlama yok.',
                  'No row contained both fields. Your chosen field was cleared. No scoring on this frame.',
                )}
              </p>
            ) : (
              <>
                <p>
                  {t('Görünen girdi', 'Visible input')} ·{' '}
                  <b>
                    {prompt.time ?? '—'} / {prompt.value}
                  </b>
                  {' + '}
                  {masked ? pairText(before) : before.code || t('boş ön ek', 'empty prefix')}
                </p>
                {frame.proposals.map((p) => (
                  <div key={p.field} className="score">
                    <strong>
                      {fieldName(t, p.field)} ·{' '}
                      {frame.selected.includes(p.field) ? t('Seçildi', 'Selected') : t('Bekletildi', 'Deferred')}
                    </strong>
                    {p.candidates.map((c) => (
                      <div key={c.token} className="sum">
                        <b>{c.token}</b>
                        <span>
                          {weights.base} + {c.bias} + {c.time} + {c.peer} = {c.score}
                        </span>
                        <span>
                          {c.score}/{p.total} · {percent(t, c.score / p.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                ))}
              </>
            )}
            <p className="outcome">
              → {pairText(frame.pair)} · {conflicts} {conflictName(t, conflicts)}
            </p>
          </div>
        )
      })}
    </section>
  )
}

function Scoring({ t, left, right, prompt }: LessonProps) {
  return (
    <details id="scores">
      <summary>{t('Puanlar ve kararlar', 'Scores and decisions')}</summary>
      <div className="lesson">
        <p>
          {t(
            'İki yöntemin ortak girdisi kaynak tablosu, sabit 42 ve açıksa notun saatidir. Otoregresif yöntem ürettiği ön eki, maskeli difüzyon ise önceki karede görünen tüm alanları kullanır. Noktalar görünmeyen alanları gösterir.',
            'Both methods receive the source table, the fixed 42 and the note time if shown. Autoregression adds only its generated prefix. Masked diffusion adds all fields visible in the previous frame. Dots stand for hidden fields.',
          )}
        </p>
        <h3>{t('Taban + tercih + saat + eşleşme = puan', 'Base + preference + time + match = score')}</h3>
        <p>
          {t(
            'Her aday 1 puanla başlar. İki ayrı alışkanlığı taklit ediyoruz. Kodda P-101’e 3, birimde °C’ye 2 ekliyoruz. Saat tutarsa 1, önceden görünen diğer alan aynı satırdaysa 6 puan daha ekliyoruz. Bu ağırlıklar çelişkiyi göstermek için seçildi.',
            'Each candidate starts with 1 point. To mimic two separate habits, we add 3 for P-101 in the code slot and 2 for °C in the unit slot. Add 1 for a matching time and 6 for sharing a row with the other visible token. These weights were chosen to illustrate a conflict.',
          )}
        </p>
        <p>
          {t(
            'Güven, aday puanının o alandaki toplam puana oranıdır. Yüzdeler yuvarlanır. Bunlar kuralın tercih gücünü gösterir. Doğruluk olasılığı ölçülmedi. En yüksek puanlı token önerilir. Tek seçimde güveni yüksek alan kazanır ve bekleyen alan sonraki turda yeniden puanlanır.',
            'Confidence is a candidate’s share of the points in its field. Rounded percentages describe the rule’s preference. No accuracy probabilities were measured. The top token in each field is proposed. With one selection, the more confident field wins and the other is rescored next round.',
          )}
        </p>
        {left.length === 1 ? (
          <p className="hint">
            {t(
              'İlk adımı atınca her iki adayın hesabı burada açılır.',
              'Take a step to see the arithmetic for both candidates here.',
            )}
          </p>
        ) : (
          <div className="columns scores">
            <Steps t={t} trace={left} masked={false} prompt={prompt} />
            <Steps t={t} trace={right} masked prompt={prompt} />
          </div>
        )}
      </div>
    </details>
  )
}

export function Comparison({ t, left, right, prompt }: LessonProps) {
  const ar = measure(left, prompt)
  const diff = measure(right, prompt)
  const message =
    diff.status === 'mixed'
      ? t(
          'Tek turda iki alan doldu. İkisini birlikte doğrulayan bir satır yok. Yeniden maskelemeyi açıp hangi alanı koruyacağını seç.',
          'One pass filled both slots. No row supports them together. Enable remasking and choose which field to keep.',
        )
      : diff.status === 'ambiguous'
        ? t(
            '42 iki satırda da var. Tutarlı bir çift seçmek zamanı geri getirmez. Notun saatini aç ve aynı çifti yeniden değerlendir.',
            'Both rows say 42. A consistent pair cannot recover the missing time. Show the note time and test the same pair again.',
          )
        : diff.status === 'other'
          ? t(
              'Düzeltme iki alanı aynı satıra taşıdı ama saat yanlış. Diğer alanı yeniden maskelemeyi dene.',
              'The repair put both fields on one row, but its time is wrong. Try remasking the other field.',
            )
          : ar.status === 'other'
            ? t(
                'Otoregresif yöntemde ilk kod birim seçimini etkiledi. Difüzyonda birim önce seçildi ya da korundu. 08.15 kaydına hangi sıranın uyduğuna dikkat et.',
                'The first code influenced the autoregressive choice of unit. Diffusion selected the unit first or kept it during repair. Notice which order fits the 08:15 row.',
              )
            : diff.mixedAt > 0
              ? t(
                  'Sonuçlar aynı. Difüzyonda iki alan birlikte seçilince oluşan çelişkiyi gidermek için bir üretim adımı daha gerekti. Bu kez paralel token sayısını bire indir.',
                  'The notes agree. Selecting both fields together in diffusion required another generation step to fix the conflict. Try one token per pass.',
                )
              : t(
                  'Kod önce seçildiğinde birim aynı kayıttan destek aldı. Saati 08.15 yap. Tek seçimle hangi alan öne geçiyor?',
                  'Choosing the code first gave the unit support from the same record. Set the time to 08:15. Which field wins with a single selection?',
                )

  return (
    <section className="comparison" id="comparison" aria-live="polite">
      <h2>{t('İki yöntemin sonucu', 'Comparing the two methods')}</h2>
      <table>
        <thead>
          <tr>
            <th>{t('Ölçüm', 'Measure')}</th>
            <th>{method(t, false)}</th>
            <th>{method(t, true)}</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>{t('İlk çift', 'First pair')}</th>
            <td>{pairText(ar.firstPair!)}</td>
            <td>{pairText(diff.firstPair!)}</td>
          </tr>
          <tr>
            <th>{t('Son çift', 'Final pair')}</th>
            <td>{pairText(ar.current.pair)}</td>
            <td>{pairText(diff.current.pair)}</td>
          </tr>
          <tr>
            <th>{t('Üretim adımı', 'Generation steps')}</th>
            <td>{ar.steps}</td>
            <td>{diff.steps}</td>
          </tr>
          <tr>
            <th>{t('Çelişkili alan · en çok → son', 'Conflicts · peak → final')}</th>
            <td>
              {ar.peak} → {ar.conflicts}
            </td>
            <td>
              {diff.peak} → {diff.conflicts}
            </td>
          </tr>
        </tbody>
      </table>
      <p>{message}</p>
    </section>
  )
}

export function Lesson({ lang, ...props }: LessonProps & { lang: Language }) {
  const { t } = props
  return (
    <>
      <div className="chapters">
        <Scoring {...props} />
        <details>
          <summary>{t('Eğitim ve örnekleme', 'Training and sampling')}</summary>
          <div className="lesson">
            <h3>{t('Bir token burada ne kadar metin?', 'How much text is one token here?')}</h3>
            <p>
              {t(
                'Bu küçük sözlükte kod ve birim birer bölünmez token. Gerçek bir metin parçalama yöntemi P-101’i birkaç tokene ayırabilir. Bu deneyde yalnızca iki boşluğu dolduruyoruz. 42 ve yazım biçimi baştan sabit.',
                'In this tiny vocabulary a whole code or unit is one token. A real tokenizer might split P-101 into several tokens. We fill just two slots. The number 42 and formatting are fixed from the start.',
              )}
            </p>
            <h3>{t('Öğrenme sırasında', 'During training')}</h3>
            <p>
              {t(
                'Otoregresif bir model, önceki tokenlardan sıradakini tahmin etmeyi öğrenir. Maskeli ayrık difüzyonda ise eğitim metnindeki bazı tokenlar farklı oranlarda özel bir maske simgesiyle değiştirilir. Model, görünür bağlamdan gizlenen tokenları tahmin etmeyi öğrenir. Bu laboratuvarda model eğitilmez ve çalıştırılmaz.',
                'An autoregressive model learns to predict the next token given earlier tokens. In discrete masked diffusion, a special mask symbol replaces tokens at varying noise levels in training text. The model learns to recover hidden tokens from visible context. This lab trains and runs no model.',
              )}
            </p>
            <h3>{t('Üretim sırasında', 'During generation')}</h3>
            <p>
              {t(
                'Otoregresif yöntem çıktıyı soldan sağa uzatır. Maskeli difüzyon birden çok boşluğa aynı anda aday önerebilir. Her turda hangi adayların kalacağını örnekleme kuralı belirler. Burada seçim deterministiktir. Aynı turdaki adaylar birbirlerini göremez. Yeni bağlam ancak sonraki turda kullanılabilir.',
                'Autoregressive generation extends the output left to right. Masked diffusion can propose tokens for many open positions at once. A sampling rule determines which to retain each round. This example makes deterministic choices. Candidates proposed in one pass cannot see each other until the next pass.',
              )}
            </p>
            <p>
              {t(
                'Bir çift hiçbir kaynak satırında yoksa seçtiğin alanı bir kez yeniden maskeleyebiliriz. Diğer alan korunur. Aynı satıra ait fakat yanlış saatli çiftte bu kural devreye girmez. Ekipman ve birim ilişkisi o satırdaki ölçüme özgüdür. Bir pompanın sıcaklığı da ölçülebilir.',
                'When no row contains a pair, we can remask your chosen field once, keeping the other one. A consistent pair from the wrong time does not trigger this rule. The link between equipment and unit comes from this reading. A pump can also have a temperature reading.',
              )}
            </p>
            <h3>{t('Sayaçları nasıl okumalı?', 'How should I read the counters?')}</h3>
            <p>
              {t(
                'Üretim adımı bir aday hesaplama turudur. Silme karesi ve bekleme sayılmaz. Paralel tahminin donanım maliyeti farklı olabilir. Burada süre veya verim ölçülmez.',
                'A generation step is one round of candidate scoring. Clearing a field and waiting cost no generation steps. Parallel prediction may have a different hardware cost. No latency or throughput is measured here.',
              )}
            </p>
            <p>
              {t(
                'Çelişkili alan sayısı, dolu alanların uygun tek bir satıra uyması için gereken en az değişiklik sayısıdır. Boşlar sayılmaz. Saat biliniyorsa yalnızca o satır uygundur. Saat bilinmiyorsa karışık çifti düzeltmek için tek değişiklik yeter ama hangisinin yanlış olduğu bilinmez.',
                'Conflicting fields count the fewest changes to filled slots needed to fit one eligible row. Empty slots do not count. A known time restricts the check to that row. With time hidden, one edit fixes a mixed pair but we cannot tell which field is wrong.',
              )}
            </p>
          </div>
        </details>
        <details>
          <summary>{t('Araştırmalar ve kaynaklar', 'Research and further reading')}</summary>
          <div className="lesson">
            <p>
              {t(
                'Bu çalışmalar dersin kavramsal dayanağıdır. Puanlar ve denetim kuralı bu örneğe özgüdür. Makalelerdeki modeller ve CAPDEC algoritması burada çalışmaz.',
                'These studies inform the lesson. The scores and record check are specific to this example. The research models and the CAPDEC algorithm are not running here.',
              )}
            </p>
            {papers(t).map((p) => (
              <article key={p.url}>
                <h3>
                  <a href={p.url} lang="en">
                    {p.name} <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </h3>
                <small>{p.author}</small>
                <p>{p.note}</p>
              </article>
            ))}
            <a href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/dlm">
              {t('Deneyin kaynak kodu', 'Experiment source code')}
            </a>
          </div>
        </details>
      </div>
      <footer>
        <a href={'/llm/' + lang + '/'}>LLM · {t('Model sunumu', 'Model serving')}</a>
        <a href={'/tfl/?lang=' + lang}>TFL · {t('Token akışı', 'Token flow')}</a>
        <a href={(lang === 'tr' ? '/tr/' : '/') + '#learning'}>
          {t('Zihin haritasına dön', 'Back to the mind map')}
        </a>
      </footer>
    </>
  )
}
