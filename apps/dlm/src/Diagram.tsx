import { Check, CircleDashed, TriangleAlert, Undo2 } from 'lucide-react'
import { fields, lastChoice, measure, type Field, type Frame, type Prompt } from './experiment'
import { conflictName, explanation, fieldName, method, percent, stepName, type T } from './copy'

// The same dot pitch draws both the scattered tokens and the legible P-101.
const font = {
  P: [30, 17, 17, 30, 16, 16, 16],
  '-': [0, 0, 0, 15, 0, 0, 0],
  '1': [4, 12, 4, 4, 4, 4, 31],
  '0': [14, 17, 17, 17, 17, 17, 14],
}
const letters = (['P', '-', '1', '0', '1'] as const).flatMap((key, i) =>
  font[key].flatMap((bits, y) =>
    [0, 1, 2, 3, 4].filter((x) => bits & (16 >> x)).map((x) => [x + 25 + 6 * i, y + 1]),
  ),
)
const scatter = Array.from({ length: 25 * 9 }, (_, i) => [i % 25, Math.floor(i / 25)]).filter(
  ([x, y]) => (x * 71 + y * 19 + x * y * 7) % 101 < x * 1.65 + 7 && (x < 21 || (y > 0 && y < 8 && x < 24)),
)
export function Display() {
  return (
    <svg className="display" viewBox="0 0 540 90" aria-hidden="true">
      {scatter.map(([x, y], i) => (
        <rect
          key={i}
          x={x * 10}
          y={y * 10}
          width="8"
          height="8"
          fill={['#95c4ff', '#2360ff', '#0d27d4', '#4f93ff'][i % 4]}
          opacity={0.5 + x / 50}
        />
      ))}
      {letters.map(([x, y], i) => (
        <rect key={'p' + i} x={x * 10} y={y * 10} width="8" height="8" fill="currentColor" />
      ))}
    </svg>
  )
}

function Mark({ masked }: { masked: boolean }) {
  return (
    <svg className="method-mark" aria-hidden="true" viewBox="0 0 52 24">
      {!masked && <path d="M6 12H46" stroke="currentColor" strokeWidth="2" />}
      {(masked ? [6, 18] : [12]).map((y) =>
        [6, 26, 46].map((x) => (
          <circle key={y + '-' + x} cx={x} cy={y} r={masked ? 4.6 : 5.5} fill="currentColor" />
        )),
      )}
    </svg>
  )
}

export function Decoder({
  t,
  masked,
  trace,
  prompt,
  idle,
}: {
  t: T
  masked: boolean
  trace: Frame[]
  prompt: Prompt
  idle: boolean
}) {
  const result = measure(trace, prompt)
  const { current, conflicts, steps, status, certain } = result
  const { pair } = current
  const Icon =
    current.cleared && !idle ? Undo2 : conflicts ? TriangleAlert : status === 'supported' ? Check : CircleDashed
  function token(field: Field) {
    const p = lastChoice(trace, field)
    const label = fieldName(t, field)
    const changed = !idle && current.selected.includes(field)
    const warning = certain.includes(field)
    const value = pair[field]
    const caption =
      current.cleared === field
        ? t('Yeniden gizli', 'Remasked')
        : !p
          ? masked
            ? t('Maske', 'Mask')
            : t('Bekliyor', 'Pending')
          : changed
            ? t('Seçildi', 'Selected')
            : t('Korundu', 'Kept')
    return (
      <div
        className={'slot' + (p ? ' filled' : '') + (changed ? ' new' : '') + (warning ? ' wrong' : '')}
        data-slot={field}
      >
        <strong>{value ?? label.toLocaleLowerCase(t('tr', 'en'))}</strong>
        <span>
          {p && (
            <span className="sr-only">
              {label} · {t('Güven', 'Confidence')}{' '}
            </span>
          )}
          {p ? percent(t, p.confidence) : '—'}
        </span>
        <small>
          {warning && <TriangleAlert size={14} aria-label={t('Kayıtla çelişiyor', 'Conflicts with record')} />}
          {caption}
        </small>
      </div>
    )
  }
  return (
    <section
      className={'decoder ' + (masked ? 'diffusion' : 'ar')}
      data-status={status}
      aria-label={method(t, masked)}
    >
      <h2>
        <Mark masked={masked} />
        {method(t, masked)}
      </h2>
      <div className="tokens">
        {token(fields[0])}
        <div className="slot fixed">
          <strong>{prompt.value}</strong>
          <span>—</span>
          <small>{t('Sabit', 'Fixed')}</small>
        </div>
        {token(fields[1])}
      </div>
      <p className={'verdict' + (conflicts ? ' alert' : '')}>
        <Icon size={19} aria-hidden="true" />
        {explanation(t, result, masked)}
      </p>
      <div className="metrics">
        <span>
          <b data-count="steps">{steps}</b> {stepName(t, steps)}
        </span>
        <span>
          <b data-count="conflicts">{conflicts}</b> {conflictName(t, conflicts)}
        </span>
      </div>
    </section>
  )
}
