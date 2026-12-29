import { useState } from 'react'
import { RotateCcw } from 'lucide-react'
import { start, Choices, Slider, Notebook, type LabProps } from '@aserdargun/lab-ui'
import { lesson } from './lesson'
import { encode, compare, shuffled, distance, type Vec } from './model'
import '../../jpa/src/style.css'
import '@aserdargun/lab-ui/lab.css'
import './style.css'

function Diagram({
  title,
  points,
  near,
  index,
}: {
  title: string
  points: Vec[]
  near: number[]
  index: number
}) {
  const xy = points.map(([x, y]) => [125 + x * 40, 125 - y * 40])
  return (
    <figure>
      <figcaption>{title}</figcaption>
      <svg
        className="scatter"
        viewBox="0 0 250 250"
        role="img"
        aria-label={title + ' · ' + (index + 1) + ' → ' + near.map((j) => j + 1).join(', ')}
      >
        {[25, 75, 125, 175, 225].map((p) => (
          <path
            key={p}
            d={'M ' + p + ' 8 V242 M8 ' + p + ' H242'}
            stroke={p === 125 ? '#b5cec6' : '#e3eeeb'}
            strokeWidth={1}
          />
        ))}
        {near.map((n) => (
          <line
            key={n}
            x1={xy[index][0]}
            y1={xy[index][1]}
            x2={xy[n][0]}
            y2={xy[n][1]}
            stroke="#017b63"
            strokeWidth="1.9"
            strokeDasharray="4 2"
          />
        ))}
        {xy.map(([x, y], j) => (
          <g key={j} transform={'translate(' + x + ',' + y + ')'}>
            <circle
              r={index === j ? 12 : 10}
              fill={j === index ? '#133d36' : near.includes(j) ? '#00765f' : '#fff'}
              stroke={j === index ? '#ef9b35' : '#00765f'}
              strokeWidth={j === index ? 3 : 1.3}
            />
            <text
              x={0}
              y={4.7}
              fontSize="14"
              fontWeight="700"
              textAnchor="middle"
              fill={j === index || near.includes(j) ? '#fff' : '#005849'}
            >
              {j + 1}
            </text>
          </g>
        ))}
      </svg>
    </figure>
  )
}
import { Alignment } from './Alignment'
function Experiment({ page, t }: LabProps) {
  return page === 'alignment' ? <Alignment t={t} /> : <Comparison page={page} t={t} />
}
function Comparison({ page, t }: LabProps) {
  const control = page === 'controls'
  const [weight, W] = useState(10),
    [k, K] = useState(1),
    [mix, M] = useState(1),
    [index, I] = useState(0)
  const reset = () => {
    W(10)
    K(1)
    M(1)
    I(0)
  }
  const names = [
    t('Kırmızı elma', 'Red apple'),
    t('Yeşil elma', 'Green apple'),
    t('Kırmızı top', 'Red ball'),
    t('Mavi top', 'Blue ball'),
    t('Kırmızı kupa', 'Red mug'),
    t('Sarı kupa', 'Yellow mug'),
    t('Kırmızı kitap', 'Red book'),
    t('Mor kitap', 'Purple book'),
  ]
  const a = encode(85),
    b = control ? (mix ? shuffled.map((n) => a[n]) : a) : encode(weight)
  const m = compare(a, b, k)
  const percent = (n: number) => Math.round(n * 100) + '%'
  const fmt = (n: number) => n.toLocaleString(t('tr-TR', 'en-US'), { maximumFractionDigits: 3 })
  const title = control
    ? t('Kötü eşleşme de kazanır mı?', 'Can a bad match win?')
    : t('Elmanın komşusu kim?', 'Who is next to the apple?')
  const tip = control
    ? t(
        'B’de örneklerin etiketlerini karıştır. Önce k = 1, sonra k = 7 dene. Sonuçları rastlantı payıyla karşılaştır.',
        'Shuffle item labels on B. Set k to 1 and then 7. Compare the results with chance.',
      )
    : t(
        'A’da tür ağır basıyor. B’de tür ağırlığını 10’dan 85’e getir. Birinci noktanın kırmızı top yerine yeşil elmaya ne zaman bağlandığını izle.',
        'Map A favours kind. Move the weight on B from 10 to 85. Watch when point 1 switches from red ball to green apple.',
      )
  const list = (ids: number[]) => ids.map((n) => n + 1 + '. ' + names[n]).join(' · ')
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{title}</h2>
          <p>{tip}</p>
          <label className="lab-choice">
            {t('İzleyeceğin nesne', 'Object to follow')}
            <select value={index} onChange={(e) => I(+e.target.value)}>
              {names.map((n, i) => (
                <option value={i} key={i}>
                  {i + 1}. {n}
                </option>
              ))}
            </select>
          </label>
          {control ? (
            <Choices
              title={t('Eşleştirme', 'Pairing')}
              items={[t('Doğru sıra', 'Matched'), t('Karıştırılmış', 'Shuffled')]}
              index={mix}
              choose={M}
            />
          ) : (
            <Slider
              label={t('B’de tür ağırlığı', 'Kind weight in B')}
              value={weight}
              min={0}
              max={100}
              onChange={W}
            />
          )}
          <Slider label={t('Komşu sayısı (k)', 'Neighbours (k)')} value={k} min={1} max={7} onChange={K} />
          <button className="outline" onClick={reset}>
            <RotateCcw />
            {t('Sıfırla', 'Reset')}
          </button>
        </div>
        <div className="board">
          <div className="maps">
            <Diagram title={t('A · Referans', 'A · Reference')} points={a} index={index} near={m.a[index]} />
            <Diagram
              title={
                'B · ' +
                (control
                  ? mix
                    ? t('Karışık', 'Shuffled')
                    : t('Eşleşmiş', 'Matched')
                  : t('Tür ', 'Kind ') + weight)
              }
              points={b}
              index={index}
              near={m.b[index]}
            />
          </div>
          <div aria-live="polite">
            <div className="stats">
              <div>
                <span>{t('Ortak komşu', 'Shared nearby')}</span>
                <b>
                  {m.hits[index].length} / {k}
                </b>
              </div>
              <div>
                <span>{t('Genel uyum', 'Mean overlap')}</span>
                <b>{percent(m.overlap)}</b>
              </div>
              <div>
                <span>{t('Rastlantı', 'Chance')}</span>
                <b>{percent(m.chance)}</b>
              </div>
              <div>
                <span>{t('Doğrusal CKA', 'Linear CKA')}</span>
                <b>{fmt(m.cka!)}</b>
              </div>
            </div>
            <p className="note">
              <strong>A → </strong>
              {list(m.a[index])}
              <br />
              <strong>B → </strong>
              {list(m.b[index])}
            </p>
            <p className="reason">
              {k === 7
                ? t(
                    'Liste doldu. Her nesne diğer yedisini de içeriyor. Rastlantı payı da %100, bu yüzden komşu skoru eşleşmeyi sınayamıyor.',
                    'The list is full. Every object includes all seven others. Even the chance baseline is 100%, so this score cannot test the pairing.',
                  )
                : control
                  ? mix
                    ? t(
                        'Kimlikleri karıştırınca aynı çizim farklı örnekleri yan yana getirdi. CKA k’den bağımsızdır.',
                        'Shuffling identities gave the same layout different neighbours. CKA does not depend on k.',
                      )
                    : t(
                        'Eşleşmeler ve konumlar aynı. İki ölçü de en yüksek değerde.',
                        'Pairings and positions match. Both metrics reach their maximum.',
                      )
                  : m.overlap === 1
                    ? t(
                        'Listeler örtüşüyor. Hizalama deneyinde döndürmenin etkisini sınayabilirsin.',
                        'The lists agree. Return to the alignment experiment to test the effect of rotation.',
                      )
                    : t(
                        'Aynı nesneleri kullandık ama özelliklere farklı önem verdik. Çizgiler seçili nesnenin komşularını gösteriyor.',
                        'The objects are the same but the features have different weights. Lines connect your object to its neighbours.',
                      )}
            </p>
          </div>
        </div>
      </section>
      <Notebook title={t('Sekiz örneği ve hesabı incele', 'Inspect all eight examples and the calculation')}>
        <p>
          {t(
            'Koordinatları elle verdiğimiz tür ve renk kodlarından üretiyoruz. Tür kodu 0,25 + ağırlık/75 ile, renk kodu 0,25 + (100 − ağırlık)/75 ile çarpılır. A’nın ağırlığı 85. Her haritada düz çizgi uzaklığına göre sıralarız. Eşitlikte küçük sıra numarası öne geçer.',
            'Hand-assigned kind and colour codes are multiplied by 0.25 + weight/75 and 0.25 + (100 − weight)/75 respectively. A uses weight 85. Each map ranks by straight-line distance. Ties favour the lower item number.',
          )}
        </p>
        <table>
          <caption>
            {t('Nokta, konum ve seçilen nesneye uzaklık', 'Point, position and distance to selected item')}
          </caption>
          <thead>
            <tr>
              <th>{t('Nesne', 'Item')}</th>
              <th>A (x, y)</th>
              <th>B (x, y)</th>
              <th>dA / dB</th>
            </tr>
          </thead>
          <tbody>
            {a.map((row, i) => (
              <tr key={i}>
                <th>
                  {i + 1}. {names[i]}
                </th>
                <td>{row.map(fmt).join(' · ')}</td>
                <td>{b[i].map(fmt).join(' · ')}</td>
                <td>
                  {fmt(distance(row, a[index]))} / {fmt(distance(b[i], b[index]))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {t(
            'Genel uyum, sekiz satırın her birindeki ortak komşu sayısının toplamını 8k’ye bölüyor. Rastlantı tabanı bağımsız, eş olasılıklı listeler için k/7. CKA, merkezlenmiş koordinatların tümüne bakıyor. Bu ölçüler yalnızca bu sekiz örnek için geçerli.',
            'Mean overlap divides the sum of shared counts across eight rows by 8k. Chance is k/7 for independent uniform lists. CKA uses all centered coordinates. These scores describe only these eight examples.',
          )}
        </p>
      </Notebook>
    </>
  )
}
start('prh', lesson, Experiment)
