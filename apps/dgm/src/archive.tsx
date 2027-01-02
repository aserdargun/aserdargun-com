import { useState } from 'react'
import { Check, FlaskConical, RotateCcw, X } from 'lucide-react'
import { Next, Notebook, type T } from '@aserdargun/lab-ui'
import {
  agents,
  ids,
  changes,
  distribution,
  evaluate,
  mazes,
  neighbours,
  opening,
  runs,
  score,
  type Entry,
  type Id,
  type Tool,
} from './model'
import { names } from './maze'

type Attempt = { parent: Id; candidate: Id; reason: ReturnType<typeof evaluate>['reason'] }
export function useTree() {
  const [archive, set] = useState(opening)
  const [parent, select] = useState<Id>('C')
  const [editable, enable] = useState(true)
  const [attempt, record] = useState<Attempt>()
  function choose(id: Id) {
    select(id)
    record(undefined)
    enable(true)
  }
  function test(candidate: Id) {
    const result = evaluate(archive, parent, candidate, editable)
    set(result.archive)
    record({ parent, candidate, reason: result.reason })
    if (result.reason === 'added') select(candidate)
  }
  return {
    archive,
    parent,
    editable,
    enable,
    attempt,
    choose,
    test,
    reset: () => {
      set(opening)
      choose('C')
    },
  }
}

function Tree({
  t,
  archive,
  parent,
  choose,
}: {
  t: T
  archive: Entry[]
  parent: Id
  choose: (id: Id) => void
}) {
  const versions = names(t)
  const nodes = distribution(archive)
  function branch(id: Id) {
    const children = archive.filter((entry) => entry.parent === id)
    const chance = nodes.find((row) => row.id === id)!.probability
    return (
      <li key={id}>
        <button aria-pressed={id === parent} onClick={() => choose(id)}>
          <b>{id}</b>
          <span>{versions[id]}</span>
          <strong>
            {score(id)}/{mazes.length}
          </strong>
          <span>
            {new Intl.NumberFormat(t('tr', 'en'), { style: 'percent', maximumFractionDigits: 1 }).format(
              chance,
            )}
          </span>
        </button>
        {children.length > 0 && <ul>{children.map((entry) => branch(entry.id))}</ul>}
      </li>
    )
  }
  return (
    <ul className="tree" aria-label={t('Arşivdeki sürümler', 'Archived versions')}>
      {branch('A')}
    </ul>
  )
}

function Delta({ t, attempt }: { t: T; attempt: Attempt }) {
  const { parent, candidate, reason } = attempt
  const before = runs(parent),
    after = runs(candidate)
  const gained = after.flatMap((m, i) => (m.solved && !before[i].solved ? [i + 1] : []))
  const lost = before.flatMap((m, i) => (m.solved && !after[i].solved ? [i + 1] : []))
  return (
    <div className="result">
      <strong>
        {parent} → {candidate} · {score(parent)}/{mazes.length} → {score(candidate)}/{mazes.length}
      </strong>
      <p>
        {reason === 'editor'
          ? t(
              'Arşive alınmadı. Aday labirentleri denedi ama kodunu düzenleme aracını kaybetti. Düzenleyiciyi koruyup tekrar dene.',
              'Rejected. The candidate tried the mazes but lost its code editor. Keep the editor and try again.',
            )
          : reason === 'repeat'
            ? t(
                'Bu sürüm zaten arşivde. İlk ebeveynini koruduk.',
                'Already archived. Its first parent stays the same.',
              )
            : t('Arşive eklendi.', 'Added to the archive.')}
      </p>
      {gained.length > 0 && (
        <p>
          {t('Yeni çözülen', 'Newly solved')} · {gained.join(', ')}
        </p>
      )}
      {lost.length > 0 && (
        <p>
          {t('Artık çözülemeyen', 'No longer solved')} · {lost.join(', ')}
        </p>
      )}
      {!gained.length && !lost.length && (
        <p>
          {t(
            'Aynı labirentleri çözdüler. Araçları değişti, puan aynı kaldı.',
            'They solved the same mazes. The tools changed while the score stayed flat.',
          )}
        </p>
      )}
    </div>
  )
}

export function Archive({
  t,
  tree,
  inspect,
}: {
  t: T
  tree: ReturnType<typeof useTree>
  inspect: (id: Id) => void
}) {
  const { archive, parent, choose, enable, editable, test, attempt, reset } = tree
  const tools: Record<Tool, string> = {
    compass: t('Pusula', 'Compass'),
    trail: t('İz kaydı', 'Trail'),
    backtrack: t('Geri dönüş', 'Backtracking'),
  }
  const remove: Record<Tool, string> = {
    compass: 'Pusulayı kaldır',
    trail: 'İz kaydını kaldır',
    backtrack: 'Geri dönüşü kaldır',
  }
  const versions = names(t)
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{t('Hangi dalı denersin?', 'Which branch would you try?')}</h2>
          <p>
            {t(
              'A’dan iki sürüm türedi. B’de pusula, C’de iz kaydı var. C’yi seçip geri dönüş ekle. Sonra eski bir dala dön ve farklı bir araç dene.',
              'A has two children. B has a compass and C records a trail. Add backtracking to C. Then select an older branch and try another tool.',
            )}
          </p>
          <h3 className="parent">
            {parent} · {versions[parent]}
          </h3>
          <label className="keep">
            <input type="checkbox" checked={editable} onChange={(e) => enable(e.target.checked)} />
            {t('Kod düzenleyiciyi koru', 'Keep the code editor')}
          </label>
          <div className="patches" role="group" aria-label={t('Bir değişiklik sına', 'Test one change')}>
            {neighbours(parent).map((id) => {
              const change = changes(parent, id)[0]
              const add = agents[id][change]
              return (
                <button key={id} className={add ? 'primary' : 'outline'} onClick={() => test(id)}>
                  <FlaskConical aria-hidden="true" />
                  <span>
                    {t(
                      add ? tools[change] + ' ekle' : remove[change],
                      (add ? 'Add ' : 'Remove ') + tools[change].toLowerCase(),
                    )}
                  </span>
                  → {id}
                </button>
              )
            })}
          </div>
          <p className="note">
            {t(
              'Her düğme bir aday sınar. Düzenleyiciyi kaldırınca adayın puanıyla arşive kabulü arasındaki farkı gör.',
              'Each button tests a candidate. Uncheck the editor to see how scoring differs from admission.',
            )}
          </p>
          <div className="buttons">
            <button className="outline" onClick={reset}>
              <RotateCcw />
              {t('Sıfırla', 'Reset')}
            </button>
            <Next to="selection">{t('Seçimi karşılaştır', 'Compare policies')}</Next>
          </div>
        </div>
        <div className="board">
          <h3>
            {t('Sürüm ağacı', 'Version tree')} · {archive.length} / {ids.length}
          </h3>
          <p className="note">
            {t(
              'Bir ebeveyn seç. Sağda çözülen labirent sayısı ve otomatik seçimdeki şansı var.',
              'Choose a parent. The right columns show mazes solved and the chance of automatic selection.',
            )}
          </p>
          <Tree t={t} archive={archive} parent={parent} choose={choose} />
          <div aria-live="polite" aria-atomic="true">
            {attempt ? (
              <Delta t={t} attempt={attempt} />
            ) : (
              <p className="reason">
                {parent} · {versions[parent]} · {t('Seçili ebeveyn', 'Selected parent')}
              </p>
            )}
          </div>
          <div className="outcomes">
            {runs(parent).map((r, i) => (
              <span key={i}>
                {i + 1}{' '}
                {r.solved ? (
                  <Check aria-label={t('Çözüldü', 'Solved')} />
                ) : (
                  <X aria-label={t('Çözülmedi', 'Unsolved')} />
                )}
              </span>
            ))}
          </div>
          <a className="route-link" href="#maze" onClick={() => inspect(parent)}>
            {t(parent + ' sürümünü labirentte incele', 'Inspect ' + parent + ' in the maze')} →
          </a>
        </div>
      </section>
      <Notebook title={t('Yüzdeleri nasıl hesapladık?', 'How are the percentages calculated?')}>
        <p>
          {t(
            'Başarı oranı α, çözülen labirent sayısının altıya bölümüdür. n, bu sürümden doğrudan türeyen ve arşive giren sürüm sayısıdır. Tam puan alanlar seçim dışı kalır. Diğerlerinin her birine şu ağırlık verilir.',
            'The success rate α is mazes solved divided by six. The value n counts direct children admitted to the archive. Perfect scores are excluded. Each remaining version receives this weight.',
          )}
        </p>
        <p className="formula">w = 1 / ((1 + exp(−10 × (α − 0.5))) × (1 + n))</p>
        <p>
          {t(
            'Her ağırlığı toplam ağırlığa böl. Başlangıçta A ile C ikişer labirent çözer. A’nın iki alt sürümü vardır, C’nin hiç yoktur. Bu yüzden C’nin şansı A’nın üç katıdır. Yüzdeler yuvarlanır.',
            'Divide each weight by the sum of the weights. Initially A and C each solve two mazes. A has two children and C has none, so C is three times as likely as A. Percentages are rounded.',
          )}
        </p>
        <p>
          {t(
            'Seçim ağırlığı makalenin C.2 ekinden gelir. Burada her araç bileşimi bir kez kaydedilir. Kod düzenleme koşulunu bir onay kutusuyla canlandırıyoruz. Araştırmada ajan gerçekten derlenir ve dosya düzenleme yeteneği sınanır.',
            'The weight follows Appendix C.2 of the paper. Here each tool combination is stored once. A checkbox represents editing ability. The study checks that the agent compiles and can still edit files.',
          )}
        </p>
      </Notebook>
    </>
  )
}
