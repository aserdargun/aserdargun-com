import { catalogSnapshotDate } from './snapshot'
import { describe, expect, it } from 'vitest'
import { catalogOn, getCatalogHealth, loadCatalog } from './catalog'
import { pricingDates, lessonEvidence, lessonCatalog } from './pricingDates'
import { convertToUsd, estimateOffer } from '../domain/pricing'
import { validateCatalogFreshness } from './validation'
import reference from './reference-rate.json'

const utc = (day: string) => new Date(day + 'T12:00:00Z')
function afterRate(offset: number) {
  return new Date(Date.parse(reference.rate.date) + offset * 86_400_000).toISOString().slice(0, 10)
}

const priceDay = '2026-10-13'

describe('dated evidence and a separate teaching clock', () => {
  it('checks every live price and free-tier record without the October lesson data', () => {
    const catalog = loadCatalog()
    const now = utc(catalogSnapshotDate)
    expect(validateCatalogFreshness(catalog, now)).toEqual([])
    expect(catalog.exchangeRates).toEqual([reference.rate])
    expect(pricingDates(catalog, getCatalogHealth(catalog, now), now)).toMatchObject({
      stale: 0,
      staleFree: 0,
      eligible: 41,
      eur: 2,
      eurWithRate: 2,
      days: [catalogSnapshotDate],
      counts: [41],
      latestStatus: 'current',
      latest: reference.rate,
      source: reference.source,
    })
  })

  it('never backfills a later observation or keeps a rate after 30 UTC days', () => {
    const catalog = loadCatalog()
    expect(
      getCatalogHealth(catalog, utc(afterRate(-1))).statusByExchangeRateId[reference.rate.id],
    ).toBe('invalid')
    expect(
      getCatalogHealth(catalog, utc(afterRate(30))).statusByExchangeRateId[reference.rate.id],
    ).toBe('current')
    expect(
      getCatalogHealth(catalog, utc(afterRate(31))).statusByExchangeRateId[reference.rate.id],
    ).toBe('stale')
    const future = pricingDates(
      catalog,
      getCatalogHealth(catalog, utc(afterRate(31))),
      utc(afterRate(31)),
    )
    expect(future.hasRate).toBe(false)
  })

  it('calculates the example on day 30 and stops on day 31, with no fallback to a later rate', () => {
    const catalog = lessonCatalog()
    const result = lessonEvidence(catalog, '2026-11-12', priceDay)
    expect(result.age).toBe(30)
    expect(result.rate?.date).toBe(priceDay)
    expect(convertToUsd(100, 'EUR', [result.rate!], priceDay).amountUsd).toBeCloseTo(111.88)
    expect(lessonEvidence(catalog, '2026-11-13', priceDay)).toEqual({ age: 31, rate: null })
    expect(lessonEvidence(catalog, '2026-10-12', priceDay).rate).toBeNull()
    expect(lessonEvidence({ ...catalog, sources: [] }, '2026-11-12', priceDay).rate).toBeNull()
  })
})

describe('source-backed December tariff checks', () => {
  function price(id: string) {
    return loadCatalog().offers.find(o => o.id === id)!.prices[0]!
  }
  function monthly(id: string, day: string, eligibleFreeTierIds: string[] = []) {
    const date = utc(day)
    const live = loadCatalog()
    // Exercise the announced transition independently after the price book rolls.
    if (id === 'cloudflare-r2-standard-global') {
      const item = live.offers.find(o => o.id === id)!
      item.verifiedAt = '2026-12-30'
      item.prices[0]!.price = 0.015
      item.prices[0]!.change = { effectiveOn: '2027-01-01', price: 0.0185 }
      for (const source of live.sources) source.accessedAt = '2026-12-30'
    }
    const catalog = catalogOn(live, date)
    const offer = catalog.offers.find((item) => item.id === id)!
    const { statusByExchangeRateId, statusByOfferId, statusByFreeTierId } = getCatalogHealth(
      catalog,
      date,
    )
    return estimateOffer(offer, catalog.scenarios[0]!, {
      freeTiers: catalog.freeTiers,
      exchangeRates: catalog.exchangeRates,
      eligibleFreeTierIds,
      statusByOfferId,
      statusByExchangeRateId,
      statusByFreeTierId,
    })
  }

  it('uses European Front Door rates and the capped EUR amount for an available CPX22', () => {
    const now = catalogSnapshotDate
    expect(monthly('azure-front-door-standard-zone6', now).totalUsd).toBeCloseTo(100 * price('azure-front-door-standard-zone6').price)
    expect(monthly('hetzner-cpx22-nuremberg', now).totalUsd).toBeCloseTo(price('hetzner-cpx22-nuremberg').monthlyCap! * reference.rate.rate)
    expect(monthly('hetzner-cpx22-nuremberg', afterRate(31)).totalUsd).toBeNull()
    expect(monthly('azure-front-door-standard-zone6', afterRate(30)).status).toBe('current')
  })

  it('applies the dated R2 rate to new subscriptions without renewing the quote', () => {
    const id = 'cloudflare-r2-standard-global'
    const before = monthly(id, '2026-12-31')
    const after = monthly(id, '2027-01-01')
    expect(before.totalUsd).toBeCloseTo((50 - 10) * 0.015)
    expect(after.totalUsd).toBeCloseTo((50 - 10) * 0.0185)
    expect(after.offer.verifiedAt).toBe(before.offer.verifiedAt)
    expect(monthly(id, '2027-01-30').status).toBe('stale')
    expect(monthly(id, '2026-12-30').totalUsd).toEqual(before.totalUsd)
  })

  it('does not stack an Always Free only entitlement on paid OCI storage', () => {
    const oracle = monthly('oracle-object-standard-frankfurt', catalogSnapshotDate, [
      'oracle-object-storage-20gb',
    ])
    expect(oracle.freeTierSavingsUsd).toBe(0)
    expect(oracle.totalUsd).toBeCloseTo((50 - 10) * price('oracle-object-standard-frankfurt').price)
  })
})
