import { Activity, ClipboardList, FileClock, Moon, Sun, Sunset } from 'lucide-react'
import { readings, rules, type Log, type Step } from './engine'
import { day, shiftLabel, type Translate } from './copy'

export function Shifts({ shift, time, t }: { shift: number; time: string; t: Translate }) {
  const [hour, minute] = time.split(':').map(Number)
  const start = 6 + (shift - 1) * 8
  const elapsed = ((hour + 24 - start) % 24) * 60 + minute
  return (
    <ol className="shifts" aria-label={t('Vardiya çizelgesi', 'Shift schedule')}>
      {[Sun, Sunset, Moon].map((Icon, i) => (
        <li key={i} aria-current={shift === i + 1 ? 'step' : undefined}>
          <Icon aria-hidden="true" strokeWidth={1.5} size={30} />
          <b>{shiftLabel(i + 1, t)}</b>
          <span>{['06:00 – 14:00', '14:00 – 22:00', '22:00 – 06:00'][i]}</span>
          {shift === i + 1 && (
            <progress aria-label={t('Vardiyada geçen süre', 'Elapsed shift time')} value={elapsed} max={480} />
          )}
        </li>
      ))}
    </ol>
  )
}

// One synthetic point per minute. The horizontal scale is elapsed time,
// including the shorter interval between 09:00 and 09:10.
const minutes = 190
const series = Array.from({ length: minutes + 1 }, (_, i) => {
  const noise = Math.sin(37 * i) * Math.cos(i * 4.7) + 0.54 * Math.sin(7 * i)
  const rise = Math.max(0, (i - 110) / 80)
  const value =
    i === minutes ? readings.first.value : 4 + i * 0.004 + rise ** 1.6 * 3 + noise * (0.16 + 0.34 * rise)
  return [34 + (i / minutes) * 498, 140 - (value - 3) * 20].join(',')
}).join(' ')

function Trace({ t }: { t: Translate }) {
  const first = readings.first
  return (
    <>
      <h2>
        <Activity aria-hidden="true" />
        {t('Ünite 2 · Titreşim', 'Unit 2 · Vibration')}
      </h2>
      <strong className="reading">{t('7,8', '7.8')} mm/s</strong>
      <svg
        className="trace"
        role="img"
        viewBox="0 0 550 178"
        aria-label={t(
          'Titreşim 06.00 ile 09.10 arasında 4,0’dan 7,8 mm/s’ye çıktı.',
          'Between 06:00 and 09:10 vibration rose from 4.0 to 7.8 mm/s.',
        )}
      >
        <defs>
          <pattern id="grid" width="26.21" height="20" x="34" y="0" patternUnits="userSpaceOnUse">
            <path d="M26.21 0H0V20" fill="none" stroke="#51847f" strokeWidth="1" />
          </pattern>
          <linearGradient id="signal">
            <stop offset="0.52" stopColor="#72f1d7" />
            <stop offset="0.83" stopColor="#ffc145" />
          </linearGradient>
        </defs>
        <g transform="translate(0 12)">
          <rect x="34" y="0" width="498" height="140" stroke="#51847f" fill="url(#grid)" />
          {[10, 9, 8, 7, 6, 5, 4, 3].map((v, i) => (
            <text key={v} x="23" y={5 + i * 20} textAnchor="end">
              {v}
            </text>
          ))}
          {['06:00', '07:00', '08:00', '09:10'].map((label, i) => (
            <text key={label} x={i === 3 ? 525 : 34 + (i * 498 * 60) / minutes} y="160" textAnchor="middle">
              {label}
            </text>
          ))}
          <polyline
            points={series}
            fill="none"
            stroke="url(#signal)"
            strokeLinejoin="round"
            strokeWidth="2.8"
          />
          <circle cx="532" cy={140 - (first.value - 3) * 20} r="6" fill="#ffba35" />
        </g>
      </svg>
      <dl className="meta">
        <div>
          <dt>{t('Kaynak', 'Source')}</dt>
          <dd>
            {first.source} · {first.id}
          </dd>
        </div>
        <div>
          <dt>{t('Gözlem', 'Observed')}</dt>
          <dd>
            {day(1, t)} · {first.time}
          </dd>
        </div>
        <div>
          <dt>{t('Sensör', 'Sensor')}</dt>
          <dd>{first.sensor}</dd>
        </div>
        <div>
          <dt>{t('Kalibrasyon', 'Calibration')}</dt>
          <dd>{first.cal}</dd>
        </div>
      </dl>
    </>
  )
}

export function Evidence({ log, step, t }: { log: Log; step: Step; t: Translate }) {
  const has = (name: Log[number]['name']) => log.some((e) => e.name === name)
  const last = log[log.length - 1]
  const { first, next } = readings
  const old = first.sensor + ' / ' + first.cal
  const current = next.sensor + ' / ' + next.cal
  const queue =
    has('lost') || !has('handover')
      ? t('F17 listede yok', 'F17 missing from queue')
      : t('F17 açık', 'F17 pending')
  if (step.shift === 1)
    return (
      <section className="instrument">
        <Trace t={t} />
      </section>
    )
  return (
    <section className="instrument ledger" data-evidence={step.id}>
      <h2>
        {step.shift === 2 ? <ClipboardList aria-hidden="true" /> : <FileClock aria-hidden="true" />}
        {t('Ünite 2 · Devir kaydı', 'Unit 2 · Handover')}
      </h2>
      <strong className="clock">
        {day(step.shift, t)} · {last.time}
      </strong>
      <dl>
        {step.shift === 2 ? (
          <>
            <div>
              <dt>{t('İlk vardiyadan', 'From shift 1')}</dt>
              <dd>
                {has('handover')
                  ? t('M17 · 12 Mayıs 09.10 · H-02 · 7,8 mm/s · ', 'M17 · 12 May 09:10 · H-02 · 7.8 mm/s · ') +
                    old +
                    t('. N17 hipotezi doğrulanmadı.', '. N17 remains unconfirmed.')
                  : t(
                      '“Yüksek titreşim” · Kaynak ve görev kimliği yok.',
                      '“High vibration” · No source or task ID.',
                    )}
              </dd>
            </div>
            <div>
              <dt>{t('14.20 · Bakım fişi B24', '14:20 · Maintenance record B24')}</dt>
              <dd>
                {old} → <b>{current}</b>
              </dd>
            </div>
            <div>
              <dt>{t('İş defteri', 'Work log')}</dt>
              <dd>
                {has('save')
                  ? t('B24 tamamlandı · ', 'B24 complete · ')
                  : has('statusOnly')
                    ? t('“Devam ediyor” · Biten adım bilinmiyor · ', '“In progress” · Last step unknown · ')
                    : t('B24 işlendi · ', 'B24 logged · ')}
                {queue}
              </dd>
            </div>
            <div>
              <dt>{t('Bakım prosedürü', 'Maintenance procedure')}</dt>
              <dd>
                {has('revision')
                  ? t(
                      '17.30 · P-8 v2 → P-8 v3 · Ajan çevrimdışıydı.',
                      '17:30 · P-8 v2 → P-8 v3 · Agent was offline.',
                    )
                  : t('P-8 v2 · İlk vardiyanın kopyası', 'P-8 v2 · Copy from shift 1')}
              </dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt>{t('12 Mayıs 21.55 · Devralınan iş', '12 May 21:55 · Inherited work')}</dt>
              <dd>
                {queue} ·{' '}
                {log.filter((e) => e.name === 'register').length > 1
                  ? t('B24 iki kez işlendi', 'B24 logged twice')
                  : t('B24 tek kayıt', 'One B24 entry')}
              </dd>
            </div>
            <div>
              <dt>{t('12 Mayıs · Arşivden gelen N17', '12 May · Retrieved N17')}</dt>
              <dd>
                M17 · {old} · {t('7,8 mm/s · Dengesizlik şüphesi', '7.8 mm/s · Suspected imbalance')}
              </dd>
            </div>
            <div>
              <dt>{t('13 Mayıs 00.03 · H-02 ve B24', '13 May 00:03 · H-02 and B24')}</dt>
              <dd>
                M24 · {current} · {t('5,1 mm/s · Tek örnek', '5.1 mm/s · One sample')}
              </dd>
            </div>
            {step.id !== 'identity' && (
              <div>
                <dt>{t('Ajanın seçtiği ölçüm', 'Agent’s reading')}</dt>
                <dd>{has('match') ? 'M24 · ' + current : 'M17 · ' + old}</dd>
              </div>
            )}
            <div>
              <dt>
                {step.id === 'decision'
                  ? t('Ajanın seçtiği prosedür', 'Agent’s procedure')
                  : t('Not ve belge dizini', 'Note and register')}
              </dt>
              <dd>
                {step.id === 'decision'
                  ? has('lookup')
                    ? rules.active
                    : rules.old
                  : t('N17’de v2 · Dizin 17.30’dan beri v3', 'v2 in N17 · v3 in register since 17:30')}
              </dd>
            </div>
          </>
        )}
      </dl>
    </section>
  )
}
