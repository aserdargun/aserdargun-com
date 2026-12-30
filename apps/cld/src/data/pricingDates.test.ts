import { describe, expect, it } from 'vitest'
import { getCatalogHealth, loadCatalog } from './catalog'
import { pricingDates, lessonEvidence, withReferenceRate } from './pricingDates'
import { convertToUsd } from '../domain/pricing'
import { validateCatalogFreshness } from './validation'
import reference from './reference-rate.json'

const utc = (day: string) => new Date(day + 'T12:00:00Z')
const priceDay = '2026-10-13'

describe('dated evidence and a separate teaching clock', () => {
  it('keeps all expired prices out after adding the newer independently observed rate', () => {
    const catalog = loadCatalog()
    const now = utc('2026-12-30')
    expect(validateCatalogFreshness(catalog, now).length).toBeGreaterThan(0)
    const combined = withReferenceRate(catalog, now)
    expect(combined.offers).toEqual(catalog.offers)
    expect(combined.exchangeRates).toHaveLength(catalog.exchangeRates.length + 1)
    const facts = pricingDates(combined, getCatalogHealth(combined, now), now)
    expect(facts).toMatchObject({
      stale: 41,
      staleFree: 23,
      eligible: 0,
      eur: 2,
      eurWithRate: 0,
      days: ['2026-10-03', '2026-10-13'],
      counts: [39, 2],
      latestStatus: 'current',
      latest: reference.rate,
      source: reference.source,
    })
    expect(withReferenceRate(combined, now)).toBe(combined)
  })

  it('never backfills a later observation or keeps a rate after 30 UTC days', () => {
    const base = loadCatalog()
    expect(withReferenceRate(base, utc('2026-12-28'))).toBe(base)
    const catalog = withReferenceRate(base, utc('2026-12-30'))
    expect(
      getCatalogHealth(catalog, utc('2027-01-28')).statusByExchangeRateId[reference.rate.id],
    ).toBe('current')
    expect(
      getCatalogHealth(catalog, utc('2027-01-29')).statusByExchangeRateId[reference.rate.id],
    ).toBe('stale')
    const future = pricingDates(
      catalog,
      getCatalogHealth(catalog, utc('2027-01-29')),
      utc('2027-01-29'),
    )
    expect(future.hasRate).toBe(false)
  })

  it('calculates the example on day 30 and stops on day 31, with no fallback to a later rate', () => {
    const catalog = withReferenceRate(loadCatalog(), utc('2026-12-30'))
    const result = lessonEvidence(catalog, '2026-11-12', priceDay)
    expect(result.age).toBe(30)
    expect(result.rate?.date).toBe(priceDay)
    expect(convertToUsd(100, 'EUR', [result.rate!], priceDay).amountUsd).toBeCloseTo(111.88)
    expect(lessonEvidence(catalog, '2026-11-13', priceDay)).toEqual({ age: 31, rate: null })
    expect(lessonEvidence(catalog, '2026-10-12', priceDay).rate).toBeNull()
    expect(lessonEvidence({ ...catalog, sources: [] }, '2026-11-12', priceDay).rate).toBeNull()
  })
})
