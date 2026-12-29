import { useState } from 'react'
import { Compass, RotateCcw } from 'lucide-react'
import { Choices, Slider, Notebook, type T } from '@aserdargun/lab-ui'
import { ring, ringLab, type Vec } from './model'

const coord = ([x, y]: Vec) => [150 + 73 * x, 150 - 73 * y]
export function Alignment({ t }: { t: T }) {
  const [mode, M] = useState(0),
    [mirror, F] = useState(false),
    [manual, adjust] = useState<number | null>(0),
    [scene, point] = useState(3)
  const result = ringLab(mode, mirror, manual)
  const fmt = (n: number) => n.toLocaleString(t('tr-TR', 'en-US'), { maximumFractionDigits: 3 })
  const dirs = t(
    'doğu,kuzeydoğu,kuzey,kuzeybatı,batı,güneybatı,güney,güneydoğu',
    'east,northeast,north,northwest,west,southwest,south,southeast',
  ).split(',')
  const reset = () => {
    M(0)
    F(false)
    adjust(0)
    point(3)
  }
  const [cx, cy] = coord(ring[scene])
  const solved = result.rmse < 1e-8
  return (
    <>
      <section className="lab-block">
        <div>
          <h2>{t('Tek dönüşüm yeter mi?', 'Can one turn fit all?')}</h2>
          <p>
            {t(
              'Bir JEPA bilyenin resmini, diğeri konumunu anlatan metni görüyor. İki haritayı yalnız 1 ve 2 ile hizala. Kalan altı sahne nerede?',
              'One JEPA sees a marble. Another reads its position. Align both maps using just 1 and 2. Where do the other six scenes land?',
            )}
          </p>
          <Choices
            title={t('Pozitif çiftler', 'Positive pairs')}
            items={[
              t('Ortak halka', 'Same ring'),
              t('Farklı halka', 'Other ring'),
              t('Yalnız öz çift', 'Self only'),
            ]}
            index={mode}
            choose={M}
          />
          <label className="flip">
            <input
              type="checkbox"
              checked={mirror}
              onChange={(e) => {
                F(e.target.checked)
                adjust(0)
              }}
            />
            {t('B haritasını aynala', 'Mirror map B')}
          </label>
          <Slider
            label={t('Elle döndür', 'Rotate manually')}
            min={-180}
            max={180}
            unit="°"
            value={manual ?? Math.round(result.solution.angle)}
            onChange={adjust}
          />
          <div className="buttons">
            <button className="primary" onClick={() => adjust(null)}>
              <Compass />
              {t('1 ve 2 ile hizala', 'Fit using 1 and 2')}
            </button>
            <button className="outline" onClick={reset}>
              <RotateCcw />
              {t('Sıfırla', 'Reset')}
            </button>
          </div>
          <p className="note">
            {t(
              'Başlangıçta B, A’ya göre 65° dönük. Elle yalnız açıyı seçersin. Otomatik çözüm yansımayı da sınar.',
              'B starts 65° from A. Manual adjustment changes only the angle. Automatic fitting also tests a reflection.',
            )}
          </p>
        </div>
        <div className="board">
          <div className="scene-pair">
            <svg
              viewBox="0 0 300 300"
              role="img"
              aria-label={t('Bilyenin yönü', 'Marble direction') + ' · ' + dirs[scene]}
            >
              <circle cx="150" cy="150" r="103" fill="none" stroke="#80af9f" strokeWidth="9" />
              <path d="M150 15V285M15 150H285" stroke="#91ab9f" strokeWidth="4" />
              <circle cx={cx} cy={cy} r="31" fill="#b24c19" />
            </svg>
            <label>
              {t('A · Görüntü    /    B · Metin', 'A · Image    /    B · Text')}
              <select aria-label={t('Sahne', 'Scene')} value={scene} onChange={(e) => point(+e.target.value)}>
                {dirs.map((d, i) => (
                  <option key={d} value={i}>
                    {i + 1} · {t('Bilyenin yönü', 'Marble direction')} — {d}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="overlay">
            <svg
              viewBox="0 0 300 300"
              role="img"
              aria-label={t(
                'Sekiz eşleşmenin iki haritada üst üste görünümü',
                'Overlay of two maps with eight matches',
              )}
            >
              <circle
                cx="150"
                cy="150"
                r="103.24"
                stroke="#acd1c4"
                strokeWidth="1.4"
                strokeDasharray="2 3"
                fill="none"
              />
              {ring.map((p, i) => {
                const [x, y] = coord(p),
                  [u, v] = coord(result.aligned[i])
                return (
                  <line
                    key={i}
                    x1={x}
                    y1={y}
                    x2={u}
                    y2={v}
                    stroke={i === scene ? '#9a4215' : '#847b6d'}
                    strokeWidth={i === scene ? 2 : 1}
                    strokeDasharray="3 3"
                  />
                )
              })}
              {ring.map((p, i) => {
                const [x, y] = coord(p)
                return (
                  <g key={i}>
                    <circle
                      cx={x}
                      cy={y}
                      r={i === scene ? 17 : 13}
                      stroke="#005849"
                      strokeWidth={i < 2 ? 3 : 1.5}
                      fill="#fff"
                    />
                    <text x={x} y={y + 5} fontSize="14" textAnchor="middle" fontWeight="700" fill="#005849">
                      {i + 1}
                    </text>
                  </g>
                )
              })}
              {result.aligned.map((p, i) => {
                const [x, y] = coord(p)
                return (
                  <g key={i}>
                    <circle
                      cx={x}
                      cy={y}
                      r={i === scene ? 20 : 16}
                      stroke="#b54d14"
                      strokeWidth={i === scene ? 3 : 1.6}
                      fill="none"
                    />
                    <text
                      x={150 + (x - 150) * 1.27}
                      y={155 + (y - 150) * 1.27}
                      fontSize="14"
                      textAnchor="middle"
                      fill="#8f3808"
                      fontWeight="700"
                    >
                      {i + 1}
                    </text>
                  </g>
                )
              })}
            </svg>
            <div>
              <h3>
                {t('Aynı sahne', 'Same scene')} · {scene + 1}
              </h3>
              <p>
                <b>A</b> · {t('İçteki yeşil sayı', 'Green inner number')}
                <br />
                <b>B</b> · {t('Dıştaki turuncu sayı', 'Orange outer number')}
              </p>
              <p className="note">
                {t(
                  'Kesikli çizgi aynı sahnenin iki konumunu bağlar.',
                  'A dashed line joins two positions of the same scene.',
                )}
              </p>
              <p>
                {t('Seçili hata', 'Selected error')} <b>{fmt(result.errors[scene])}</b>
              </p>
            </div>
          </div>
          <div role="status">
            <div className="stats">
              <div>
                <span>{t('Uygulanan açı', 'Angle applied')}</span>
                <b>{Math.round(manual ?? result.solution.angle)}°</b>
              </div>
              <div>
                <span>{t('6 test · KOKH', '6 tests · RMSE')}</span>
                <b>{fmt(result.rmse)}</b>
              </div>
              <div>
                <span>{t('Spektral boşluk', 'Spectral gap')}</span>
                <b>{fmt(result.gap)}</b>
              </div>
            </div>
            <p className="reason">
              {manual === null && result.solution.mirror && (
                <strong>{t('Yansıma uygulandı. ', 'Reflection applied. ')}</strong>
              )}
              {mode === 2
                ? t(
                    'Her durum yalnız kendisiyle eşleşirse pek çok farklı haritanın kaybı sıfır olur. Burada iki olası çözüm görüyoruz. Boşluk kapanınca tek bir hizalama garantisi kalmaz.',
                    'When every state pairs only with itself, many maps have zero loss. These are two possible solutions. The gap vanishes and the uniqueness guarantee is lost.',
                  )
                : mode === 1
                  ? t(
                      'B’de bazı durumlar farklı komşularla eğitildi. İlk iki nokta tam otursa bile kalanların hatasını tek dönüşümle silemezsin.',
                      'Some states in B now train with different neighbours. Even a perfect fit on the anchors cannot remove the other errors with one transform.',
                    )
                  : solved
                    ? t(
                        'Altı test sahnesi de yerini buldu. Şimdi farklı halkayı dene. Modelin ilişkileri değişince dönüşüm yine yeter mi?',
                        'All six test scenes coincide. Try the other ring. Will one transformation still work when the relationships change?',
                      )
                    : t(
                        'Aynı numaralı iki işaretin merkezlerini çakıştır. Altı test hatasının karelerinin ortalamasının karekökü (KOKH) sıfıra yaklaştıkça uyum artar.',
                        'Bring matching numbers together. Alignment improves as the root mean square error (RMSE) of the six test scenes approaches zero.',
                      )}
            </p>
          </div>
        </div>
      </section>
      <Notebook
        title={t(
          'Çözüm nereden geliyor? Teorem 1 ve Önerme 1',
          'Where does the solution come from? Theorem 1 and Proposition 1',
        )}
      >
        <p>
          {t(
            'Bu küçük dünya için optimumu doğrudan hesaplayabiliyoruz. Sekiz durum eş olasılıklı. Pozitif çiftlerin geçişi P = ½I + ¼(sol + sağ). Merkezlenmiş ve beyazlatılmış iki boyutlu çözüm hᵢ = √2 (cos θᵢ, sin θᵢ), θᵢ = 2πi/8 ve i = 0,…,7. Bu, halkanın sabit olmayan ilk iki özvektörüdür.',
            'We can compute an optimum directly for this world. Eight states are equiprobable. Positive pairs follow P = ½I + ¼(left + right). A centered and whitened solution is hᵢ = √2 (cos θᵢ, sin θᵢ) with θᵢ = 2πi/8 and i = 0,…,7. These are the first two nonconstant eigenmodes of the ring.',
          )}
        </p>
        <p>
          {t(
            'A’nın halka sırası 1–2–3–4–5–6–7–8. Farklı halka modunda B, 1–2–7–5–4–6–3–8 sırasını kullanır. Yalnız öz çift modunda iki dağılım da P = I. Burada farklı sıralar hâlâ en iyi çözümlerdir.',
            'A uses ring order 1–2–3–4–5–6–7–8. The other ring uses 1–2–7–5–4–6–3–8 in B. In self-only mode both use P = I. Here different orderings remain optimal.',
          )}
        </p>
        <p>
          {t(
            'İlk iki çifti kullanıp hem doğrudan hem yansıtılmış döndürmenin hatasını en aza indiriyoruz. Altı test noktası bu seçime girmez. Çözüm yalnızca bu özel örneği açıklar.',
            'We minimise the anchor error for a rotation and for a reflected rotation. The six test points play no part in that choice. This is a worked example of a special case.',
          )}
        </p>
        <table>
          <caption>{t('Hizalama sonrası uzaklıklar', 'Distances after alignment')}</caption>
          <thead>
            <tr>
              <th>{t('Sahne', 'Scene')}</th>
              <th>{t('Rol', 'Use')}</th>
              <th>{t('Uzaklık', 'Distance')}</th>
            </tr>
          </thead>
          <tbody>
            {result.errors.map((e, i) => (
              <tr key={i}>
                <td>
                  {i + 1} · {dirs[i]}
                </td>
                <td>{i < 2 ? t('Hizalama', 'Fit') : t('Sınama', 'Test')}</td>
                <td>{fmt(e)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          <a href="https://arxiv.org/pdf/2610.39302#page=3">
            {t('Özgün çalışma · §2.1', 'Original paper · §2.1')}
          </a>{' '}
          ·{' '}
          <a href={'/jpa/?lang=' + t('tr', 'en') + '#guide'}>
            {t('JPA’da tahminciyi incele', 'Explore prediction in JPA')}
          </a>
        </p>
      </Notebook>
    </>
  )
}
