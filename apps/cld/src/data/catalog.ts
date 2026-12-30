import { localizedData } from '../i18n'
import type {
  Catalog,
  CatalogHealth,
  ExchangeRate,
  FreeTier,
  Offer,
  Source,
  VerificationStatus,
} from '../domain/catalog'
import {
  hasExactSourceEvidence,
  sourceEvidenceIssue,
  sourceEvidenceSetIssues,
  type SourceEvidenceIssue,
} from '../domain/sourceEvidence'
import reference from './reference-rate.json'
import freeTiers from './free-tiers.json'
import offers from './offers.json'
import providers from './providers.json'
import scenarios from './scenarios.json'
import sources from './sources.json'
import { catalogSchema } from './schemas'

const bundledCatalog = {
  providers,
  sources: [...sources, reference.source],
  offers,
  freeTiers,
  exchangeRates: [reference.rate],
  scenarios,
}

// A quoted future tariff applies to new subscriptions from the published UTC
// date. The observation date never moves, including when the new price starts.
export function catalogOn(catalog: Catalog, day: Date): Catalog {
  const date = day.toISOString().slice(0, 10)
  return {
    ...catalog,
    offers: catalog.offers.map((offer) => ({
      ...offer,
      prices: offer.prices.map((p) =>
        p.change && date >= p.change.effectiveOn ? { ...p, price: p.change.price } : p,
      ),
    })),
  }
}

export function loadCatalog(input: unknown = bundledCatalog): Catalog {
  return localizedData(catalogSchema.parse(input))
}

// Product contract: a verification older than this many days is stale and is
// excluded from pricing and ranking. The window is never widened to pass a gate.
export const verificationWindowDays = 30

function utcMidnight(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

export function verificationAgeInDays(verifiedAt: string, today: Date): number {
  const verifiedOn = new Date(`${verifiedAt}T00:00:00.000Z`)
  return Math.floor((utcMidnight(today) - verifiedOn.getTime()) / 86_400_000)
}

function verificationStatus(
  verifiedAt: string,
  sourceIds: string[],
  sourcesById: Map<string, Source>,
  expectedOwner: Source['owner'],
  expectedKind: Source['kind'],
  today: Date,
): VerificationStatus {
  if (!hasExactSourceEvidence(sourceIds, sourcesById, expectedOwner, expectedKind, true)) {
    return 'invalid'
  }

  const ageInDays = verificationAgeInDays(verifiedAt, today)
  const todayAtUtcMidnight = utcMidnight(today)
  if (
    !Number.isFinite(ageInDays) ||
    ageInDays < 0 ||
    sourceIds.some(
      (id) =>
        new Date(`${sourcesById.get(id)!.accessedAt}T00:00:00.000Z`).getTime() > todayAtUtcMidnight,
    )
  )
    return 'invalid'
  return ageInDays > verificationWindowDays ? 'stale' : 'current'
}

export { sourceEvidenceIssue }
export type { SourceEvidenceIssue }

function collectInvalidReferences(catalog: Catalog, sourcesById: Map<string, Source>): string[] {
  const invalidReferences: string[] = []
  const addInvalid = (
    record: string,
    sourceIds: string[],
    expectedOwner: Source['owner'],
    expectedKind: Source['kind'],
    requireAtLeastOne = false,
  ) => {
    sourceEvidenceSetIssues(
      sourceIds,
      sourcesById,
      expectedOwner,
      expectedKind,
      requireAtLeastOne,
    ).forEach((setIssue) => {
      if (setIssue.type === 'empty') {
        invalidReferences.push(`${record}:empty`)
      } else {
        invalidReferences.push(
          `${record}:${setIssue.sourceId}${setIssue.issue === 'missing' ? '' : `:${setIssue.issue}`}`,
        )
      }
    })
  }

  catalog.providers.forEach((provider) => {
    addInvalid(
      `provider:${provider.id}:purchase`,
      provider.purchaseSourceIds,
      provider.id,
      'purchase',
      true,
    )
    provider.regions.forEach((region) =>
      addInvalid(
        `provider:${provider.id}:region:${region.id}`,
        [region.sourceId],
        provider.id,
        'regions',
      ),
    )
  })
  catalog.offers.forEach((offer) =>
    addInvalid(`offer:${offer.id}`, offer.sourceIds, offer.providerId, 'pricing'),
  )
  catalog.freeTiers.forEach((freeTier) =>
    addInvalid(`free-tier:${freeTier.id}`, freeTier.sourceIds, freeTier.providerId, 'free-tier'),
  )
  catalog.exchangeRates.forEach((exchangeRate) => {
    const issue = sourceEvidenceIssue(
      sourcesById.get(exchangeRate.sourceId),
      'ecb',
      'exchange-rate',
    )
    if (issue) {
      invalidReferences.push(
        `exchange-rate:${exchangeRate.id}:${exchangeRate.sourceId}${issue === 'missing' ? '' : `:${issue}`}`,
      )
    }
  })

  return invalidReferences
}

function statusesFor<T extends Offer | FreeTier>(
  records: T[],
  sourcesById: Map<string, Source>,
  expectedKind: 'pricing' | 'free-tier',
  today: Date,
): Record<string, VerificationStatus> {
  return Object.fromEntries(
    records.map((record) => [
      record.id,
      verificationStatus(
        record.verifiedAt,
        record.sourceIds,
        sourcesById,
        record.providerId,
        expectedKind,
        today,
      ),
    ]),
  )
}

export function getCatalogHealth(catalog: Catalog, today: Date): CatalogHealth {
  const sourcesById = new Map(catalog.sources.map((source) => [source.id, source]))
  const statusByOfferId = statusesFor(catalog.offers, sourcesById, 'pricing', today)
  const statusByFreeTierId = statusesFor(catalog.freeTiers, sourcesById, 'free-tier', today)
  const statusByExchangeRateId = Object.fromEntries(
    catalog.exchangeRates.map(
      (exchangeRate) =>
        [
          exchangeRate.id,
          verificationStatus(
            exchangeRate.date,
            [exchangeRate.sourceId],
            sourcesById,
            'ecb',
            'exchange-rate',
            today,
          ),
        ] satisfies [string, VerificationStatus],
    ),
  )
  const statusValues = [...Object.values(statusByOfferId), ...Object.values(statusByFreeTierId)]
  const invalidReferences = collectInvalidReferences(catalog, sourcesById)

  return {
    statusByOfferId,
    statusByFreeTierId,
    statusByExchangeRateId,
    invalidReferences,
    staleCount: statusValues.filter((status) => status === 'stale').length,
    invalidCount: invalidReferences.length,
  }
}

export function getUsableExchangeRates(
  catalog: Pick<Catalog, 'exchangeRates'>,
  health: Pick<CatalogHealth, 'statusByExchangeRateId'>,
): ExchangeRate[] {
  return catalog.exchangeRates.filter(
    (exchangeRate) => health.statusByExchangeRateId[exchangeRate.id] === 'current',
  )
}
