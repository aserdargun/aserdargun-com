import { formatLocale, t, tf } from '../i18n'
import { catalogSnapshotDate } from '../data/snapshot'
import type { PricingDates } from '../data/pricingDates'
import { verificationWindowDays } from '../data/catalog'
import { CalendarDays, Info } from 'lucide-react'

const formatter = new Intl.DateTimeFormat(formatLocale, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const number = new Intl.NumberFormat(formatLocale, {
  minimumFractionDigits: 4,
  maximumFractionDigits: 6,
})

function Day({ day }: { day?: string }) {
  return day ? (
    <time dateTime={day}>{formatter.format(new Date(day + 'T00:00:00Z'))}</time>
  ) : (
    <>{t('kayıt yok')}</>
  )
}

function Days({ days }: { days: string[] }) {
  return (
    <>
      <Day day={days[0]} />
      {days.length > 1 && (
        <>
          {' '}
          – <Day day={days.at(-1)} />
        </>
      )}
    </>
  )
}

export function DateStrip({ dates }: { dates: PricingDates }) {
  const { latest, source, latestStatus } = dates
  return (
    <dl className="hero__trust" aria-label={t('Kayıtların tarihleri')}>
      <div>
        <dt>{t('Tekliflerin kontrol günleri')}</dt>
        <dd>
          <Days days={dates.days} />
        </dd>
      </div>
      <div>
        <dt>{t('Kayıtlı son ECB kuru')}</dt>
        <dd>
          {latest && source ? (
            <a href={source.url} target="_blank" rel="noreferrer">
              <Day day={latest.date} /> ↗
              <span>
                1 EUR = {number.format(latest.rate)} USD{latestStatus === 'stale' && t(' · Arşiv')}
              </span>
            </a>
          ) : (
            t('kayıt yok')
          )}
        </dd>
      </div>
      <div>
        <dt>{t('Fiyat kataloğu sürümü')}</dt>
        <dd>
          <Day day={catalogSnapshotDate} />
        </dd>
      </div>
      <div>
        <dt>{t('Arayüz derlemesi · UTC')}</dt>
        <dd>
          <Day day={import.meta.env.CLD_BUILD_DAY} />
        </dd>
      </div>
    </dl>
  )
}

export function DateNotice({ dates }: { dates: PricingDates }) {
  return (
    <div className="catalog-notice date-notice" role="status">
      <CalendarDays size={20} aria-hidden="true" />
      <div>
        <strong>
          {t('Değerlendirme günü')} · <Day day={dates.today} /> UTC
        </strong>
        {dates.freeCurrent > 0 && (
          <p>
            <a href="#ucretsiz-katmanlar">
              {tf('{0} ücretsiz kullanım koşulunu incele', [dates.freeCurrent])}
            </a>
            {' · '}
            {t(
              'Liste fiyatına dâhil haklar hesaba katılır. Hesaba özel kredi ve kotalar otomatik düşülmez.',
            )}
          </p>
        )}
        {dates.stale + dates.staleFree > 0 && (
          <p>
            {tf(
              '{0} teklif ve {1} ücretsiz kullanım kaydı 30 günden eski. Bu kayıtlar sıralamaya girmez.',
              [dates.stale, dates.staleFree],
            )}
          </p>
        )}
        {!dates.hasRate && (
          <p>
            {t(
              'Güncel ve kaynaklı ECB EUR/USD kuru yok. EUR fiyatlar için USD toplamı ve sıralama üretilmez.',
            )}
          </p>
        )}
        <p>
          {t(
            'Tarihler UTC gününe göre hesaplanır. Yeni bir derleme fiyatı yenilemez. Kaynak erişimi, fiyatın kontrolü ve kurun ilanı ayrı olaylardır.',
          )}
        </p>
        <p>
          {t('Kontrol gününe göre teklifler')} ·{' '}
          {dates.days.map((day, i) => (
            <span key={day}>
              {i > 0 && ' / '}
              <Day day={day} /> ({dates.counts[i]})
            </span>
          ))}
        </p>
        {dates.source && (
          <p>
            {t('ECB kaynağına erişim')} · <Day day={dates.source.accessedAt} />
          </p>
        )}
      </div>
    </div>
  )
}

// Always repeat the eligibility constraint beside the decision, including deep links.
export function PricingScope({ dates }: { dates: PricingDates }) {
  const { latest, days, eur, eurWithRate } = dates
  return (
    <aside className="price-scope" data-testid="price-scope" aria-label={t('Fiyat ve kur kapsamı')}>
      <Info aria-hidden="true" size={18} />
      <div>
        <strong>
          {dates.eligible === 0
            ? t('Güncel fiyat sıralaması yok')
            : tf('{0} / {1} teklif tarih kontrolünü geçti', [dates.eligible, dates.total])}
        </strong>
        <p>
          {t('Fiyat kontrolü')} · <Days days={days} />
          {latest && (
            <>
              {' '}
              · {t('Son ECB kuru')} · <Day day={latest.date} />
            </>
          )}
        </p>
        {dates.stale > 0 && (
          <p>
            {tf(
              '{0} teklif {1} günlük süreyi aştı. Arşivde yalnızca eski birim fiyatları inceleyebilirsin.',
              [dates.stale, verificationWindowDays],
            )}
          </p>
        )}
        {eur > eurWithRate && (
          <p>
            {dates.hasRate
              ? t(
                  'Yeni kur, eski fiyatı yenilemez. Fiyat gününden sonraki kurla USD hesabı yapılmaz.',
                )
              : t('Geçerli kur bulunmadığında EUR tutarları USD sıralamasına girmez.')}
          </p>
        )}
        <a href="#kur-deneyi">{t('Kur seçimini dene')} →</a>
      </div>
    </aside>
  )
}
