import { t, tf } from '../i18n'
import type { PricingDates } from '../data/pricingDates'
import { PricingScope } from './PricingDates'
import { useState, type ReactNode } from 'react'
import type { Offer } from '../domain/catalog'

interface OfferExplorerProps {
  dates?: PricingDates
  showAllOffers?: (includeExpired: boolean) => void
  setIncludeStale?: (value: boolean) => void
  offers: readonly Offer[]
  filterBar: ReactNode
  comparisonTable: ReactNode
}

export function OfferExplorer({
  offers,
  filterBar,
  comparisonTable,
  dates,
  showAllOffers,
  setIncludeStale,
}: OfferExplorerProps) {
  const [open, setOpen] = useState(false)

  const archive = dates && dates.stale > 0 && dates.stale === dates.total
  return (
    <section
      className="offer-explorer page-section"
      id="karsilastirma"
      aria-labelledby="offer-explorer-heading"
    >
      <header className="page-section__heading">
        <div>
          <p className="section-kicker">{t('Kanıt katmanı')}</p>
          <h2 id="offer-explorer-heading">{t('Teklif ayrıntıları')}</h2>
        </div>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => {
            if (archive && !open) setIncludeStale?.(true)
            setOpen(!open)
          }}
        >
          {open
            ? t('Teklif ayrıntılarını kapat')
            : archive
              ? t('Arşiv fiyatlarını incele')
              : tf('Tüm teklif ayrıntıları · {0}', [offers.length])}
        </button>
      </header>
      {dates && <PricingScope dates={dates} />}
      {open ? (
        <>
          {dates &&
            (archive || (dates.eligible === dates.total && offers.length < dates.total)) && (
              <div className="archive-count">
                <p>
                  {tf(
                    archive
                      ? 'Seçili filtrelere göre {0} / {1} arşiv kaydı gösteriliyor.'
                      : 'Filtrelerle {0} / {1} teklif gösteriliyor.',
                    [offers.length, dates.total],
                  )}
                </p>
                {offers.length < dates.total && (
                  <button type="button" onClick={() => showAllOffers?.(Boolean(archive))}>
                    {archive ? t('Tüm arşivi göster') : t('Tüm teklifleri göster')}
                  </button>
                )}
              </div>
            )}
          {filterBar}
          {offers.length > 0 ? (
            comparisonTable
          ) : (
            <div className="offer-explorer__empty" role="status">
              <h3>{t('Bu filtrelerle eşleşen teklif yok')}</h3>
              <p>{t('Filtreleri temizleyin veya senaryo kapsamına dönün.')}</p>
            </div>
          )}
        </>
      ) : null}
    </section>
  )
}
