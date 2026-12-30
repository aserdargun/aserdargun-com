import { useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import { formatLocale, t, tf } from '../i18n'
import { verificationAgeInDays, verificationWindowDays } from '../data/catalog'
import { lessonEvidence } from '../data/pricingDates'
import exercise from '../data/date-lesson.json'
import type { Catalog } from '../domain/catalog'
import { convertToUsd } from '../domain/pricing'

const { priceDay, alternateRateDay, firstDecisionDay, exampleEUR } = exercise
const firstAge = verificationAgeInDays(priceDay, new Date(firstDecisionDay))
const choices = [priceDay, alternateRateDay, 'none']
const dayOptions = [firstAge, verificationWindowDays, verificationWindowDays + 1]
const localDate = new Intl.DateTimeFormat(formatLocale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const display = (date: string) => localDate.format(new Date(date + 'T00:00:00Z'))
const money = new Intl.NumberFormat(formatLocale, {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const rateNumber = new Intl.NumberFormat(formatLocale, { minimumFractionDigits: 4 })
const dayOf = (age: number) =>
  new Date(Date.parse(priceDay) + age * 86400000).toISOString().slice(0, 10)

function initialExercise() {
  const query = new URLSearchParams(window.location.search)
  const age = Number(query.get('age'))
  const eur = Number(query.get('eur'))
  const selection = query.get('fx') ?? ''
  return {
    age: dayOptions.includes(age) ? age : firstAge,
    eur: Number.isInteger(eur) && eur >= 10 && eur <= 500 && eur % 10 === 0 ? eur : exampleEUR,
    selection: choices.includes(selection) ? selection : '',
  }
}

export function DateLesson({ catalog }: { catalog: Catalog }) {
  const [state, setState] = useState(initialExercise)
  const { age, eur, selection } = state
  const day = dayOf(age)
  const { rate } = lessonEvidence(catalog, day, priceDay)
  const answer = rate?.date ?? 'none'
  const converted = rate ? convertToUsd(eur, 'EUR', [rate], priceDay).amountUsd : null
  const correct = selection === answer
  const update = (change: Partial<typeof state>, reset = false) => {
    const next = { ...state, ...change }
    setState(next)
    const url = new URL(window.location.href)
    for (const [key, value] of [
      ['age', String(next.age)],
      ['eur', String(next.eur)],
      ['fx', next.selection],
    ] as const) {
      if (!value || reset) url.searchParams.delete(key)
      else url.searchParams.set(key, value)
    }
    url.hash = 'kur-deneyi'
    window.history.replaceState(window.history.state, '', url)
  }
  return (
    <section
      id="kur-deneyi"
      className="fx-lesson"
      aria-labelledby="fx-heading"
      data-version={exercise.version}
    >
      <div>
        <p className="section-kicker">{t('Tarihli alıştırma · Kurgusal fiyat')}</p>
        <h2 id="fx-heading">{t('Hangi kuru kullanırsın?')}</h2>
        <p>
          {tf(
            '{0} tarihinde bir sunucu için aylık {1} EUR fiyat aldığını düşün. Teklifi {2} tarihinde inceliyorsun.',
            [display(priceDay), eur, display(day)],
          )}
        </p>
        <p className="lesson-caption">
          {t(
            'Fiyat örnektir. Kurlar ECB kayıtlarından gelir. Deney, sağlayıcı sonuçlarını etkilemez.',
          )}
        </p>
        <label className="lesson-amount">
          <span>
            {t('Aylık örnek fiyat')} <b>{eur} EUR</b>
          </span>
          <input
            type="range"
            min="10"
            max="500"
            step="10"
            value={eur}
            aria-label={t('Aylık örnek fiyat')}
            aria-valuetext={eur + ' EUR'}
            onChange={(e) => update({ eur: Number(e.currentTarget.value) })}
          />
        </label>
        <fieldset>
          <legend>{t('1 · Teklif kaç günlük?')}</legend>
          <div>
            {dayOptions.map((d) => (
              <button
                key={d}
                type="button"
                aria-pressed={age === d}
                data-age={d}
                onClick={() => update({ age: d, selection: '' })}
              >
                {tf('{0} gün', [d])}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      <div>
        <fieldset>
          <legend>{t('2 · USD hesabı için seçim yap')}</legend>
          <div>
            {choices.map((date) => (
              <button
                type="button"
                key={date}
                data-fx={date}
                aria-pressed={selection === date}
                onClick={() => update({ selection: date })}
              >
                {date === 'none' ? t('Hiçbiri') : display(date)}
              </button>
            ))}
          </div>
        </fieldset>
        <div
          className="lesson-feedback"
          aria-live="polite"
          data-result={selection ? (correct ? 'correct' : 'retry') : 'ready'}
        >
          {!selection ? (
            <p>{t('Önce fiyatın geçerliliğini, sonra kurun tarihini kontrol et.')}</p>
          ) : (
            <>
              <strong>{correct ? t('Doğru seçim') : t('Bir daha düşün')}</strong>
              {age > verificationWindowDays ? (
                <p>
                  {t(
                    '31. günde fiyatın süresi doldu. Daha yeni bir kur bulsan bile önce fiyatı yeniden doğrulaman gerekir.',
                  )}
                </p>
              ) : rate && converted !== null ? (
                <>
                  <p>
                    {t(
                      '27 Ekim kuru fiyat gününden sonra geliyor. Bu nedenle 13 Ekim’deki son uygun kuru kullanırız.',
                    )}
                  </p>
                  {correct && (
                    <p className="lesson-formula">
                      {eur} EUR × {rateNumber.format(rate.rate)} ={' '}
                      <b>{money.format(converted)} USD</b>
                    </p>
                  )}
                  <p>
                    {age === verificationWindowDays
                      ? t('30. gün hâlâ geçerli. Şimdi 31. günü dene.')
                      : t('Şimdi fiyatı değiştir veya 30. ve 31. günleri karşılaştır.')}
                  </p>
                </>
              ) : (
                <p>{t('Uygun tarihli kur kanıtı bulunamadı.')}</p>
              )}
            </>
          )}
        </div>
        <details>
          <summary>{t('İleri düzey · Kural ve kaynaklar')}</summary>
          <p>
            {t(
              'Hem fiyat hem kur değerlendirme gününde 0–30 günlük olmalıdır. Fiyat gününü aşmayan uygun kurların en yenisi seçilir. Fiyat zaten USD ise kur gerekmez.',
            )}
          </p>
          {choices.slice(0, 2).map((day) => {
            const entry = catalog.exchangeRates.find((r) => r.date === day)
            const source = catalog.sources.find((s) => s.id === entry?.sourceId)
            return (
              entry &&
              source && (
                <a key={day} href={source.url} target="_blank" rel="noreferrer">
                  ECB · {display(day)} · 1 EUR = {rateNumber.format(entry.rate)} USD ↗
                </a>
              )
            )
          })}
        </details>
        <div className="lesson-actions">
          <button
            type="button"
            onClick={() => update({ age: firstAge, selection: '', eur: exampleEUR }, true)}
          >
            <RotateCcw aria-hidden="true" size={15} /> {t('Deneyi sıfırla')}
          </button>
          <a href="#karsilastirma">
            {t('Teklifleri incele')} <ArrowRight size={15} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  )
}
