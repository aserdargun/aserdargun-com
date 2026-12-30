import {
  getCatalogHealth,
  getUsableExchangeRates,
  verificationAgeInDays,
  verificationWindowDays,
} from './catalog'
import { exchangeRateSchema, sourceSchema } from './schemas'
import type { Catalog, CatalogHealth } from '../domain/catalog'
import { selectEurUsdExchangeRate } from '../domain/pricing'
import { sourceEvidenceIssue } from '../domain/sourceEvidence'
import reference from './reference-rate.json'

// A reference observation is independent of the date of the price book.
// Do not add it to the historical snapshot or move any offer's verification day.
export function withReferenceRate(catalog: Catalog, today: Date): Catalog {
  const observation = exchangeRateSchema.safeParse(reference.rate)
  const evidence = sourceSchema.safeParse(reference.source)
  if (!observation.success || !evidence.success) return catalog
  const { data: rate } = observation
  const { data: source } = evidence
  const url = new URL(source.url)
  if (
    source.id !== rate.sourceId ||
    sourceEvidenceIssue(source, 'ecb', 'exchange-rate') ||
    url.hostname !== 'data-api.ecb.europa.eu' ||
    url.pathname !== '/service/data/EXR/D.USD.EUR.SP00.A' ||
    url.searchParams.get('startPeriod') !== rate.date ||
    url.searchParams.get('endPeriod') !== rate.date ||
    rate.date > source.accessedAt ||
    verificationAgeInDays(source.accessedAt, today) < 0 ||
    catalog.exchangeRates.some((r) => r.id === rate.id || r.date === rate.date) ||
    catalog.sources.some((s) => s.id === source.id)
  )
    return catalog
  return {
    ...catalog,
    sources: [...catalog.sources, source],
    exchangeRates: [...catalog.exchangeRates, rate],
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
