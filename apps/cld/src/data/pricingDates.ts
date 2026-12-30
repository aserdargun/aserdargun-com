import {
  getCatalogHealth,
  getUsableExchangeRates,
  verificationAgeInDays,
  verificationWindowDays,
} from './catalog'
import { exchangeRateSchema, sourceSchema } from './schemas'
import type { Catalog, CatalogHealth } from '../domain/catalog'
import { selectEurUsdExchangeRate } from '../domain/pricing'
import exercise from './date-lesson.json'

// This exercise deliberately uses a different clock from the current price book.
export function lessonCatalog(): Catalog {
  return {
    exchangeRates: exercise.rates.map((r) => exchangeRateSchema.parse(r)),
    sources: exercise.sources.map((s) => sourceSchema.parse(s)),
    providers: [],
    offers: [],
    freeTiers: [],
    scenarios: [],
  }
}

export function pricingDates(catalog: Catalog, health: CatalogHealth, today: Date) {
  const rates = getUsableExchangeRates(catalog, health)
  const latest = selectEurUsdExchangeRate(
    catalog.exchangeRates.filter((r) => health.statusByExchangeRateId[r.id] !== 'invalid'),
  )
  const source = latest && catalog.sources.find((s) => s.id === latest.sourceId)
  const days = [...new Set(catalog.offers.map((o) => o.verifiedAt))].sort()
  const eur = catalog.offers.filter((o) => o.prices.some((p) => p.currency === 'EUR'))
  const eligible = catalog.offers.filter(
    (o) =>
      health.statusByOfferId[o.id] === 'current' &&
      (!eur.includes(o) || selectEurUsdExchangeRate(rates, o.verifiedAt)),
  )
  const stale = catalog.offers.filter((o) => health.statusByOfferId[o.id] === 'stale').length
  const staleFree = catalog.freeTiers.filter(
    (t) => health.statusByFreeTierId[t.id] === 'stale',
  ).length
  const eurWithRate = eur.filter((o) => selectEurUsdExchangeRate(rates, o.verifiedAt)).length
  return {
    counts: days.map((day) => catalog.offers.filter((o) => o.verifiedAt === day).length),
    today: today.toISOString().slice(0, 10),
    days,
    latest,
    source,
    stale,
    staleFree,
    total: catalog.offers.length,
    freeCurrent: catalog.freeTiers.filter(
      (tier) => health.statusByFreeTierId[tier.id] === 'current',
    ).length,
    eligible: eligible.length,
    eur: eur.length,
    eurWithRate,
    hasRate: rates.length > 0,
    latestStatus: latest ? health.statusByExchangeRateId[latest.id] : null,
  }
}
export type PricingDates = ReturnType<typeof pricingDates>

// Fixed exercise clock. Only the selected decision date changes. These values
// never enter the scenario calculator, the provider ranking or saved notes.
export function lessonEvidence(catalog: Catalog, day: string, priceDay: string) {
  const clock = new Date(day + 'T12:00:00Z')
  const age = verificationAgeInDays(priceDay, clock)
  const health = getCatalogHealth(catalog, clock)
  const usable = getUsableExchangeRates(catalog, health)
  const rate =
    age < 0 || age > verificationWindowDays ? null : selectEurUsdExchangeRate(usable, priceDay)
  return { age, rate }
}
