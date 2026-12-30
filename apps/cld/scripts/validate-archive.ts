// This release is the read-only October catalog and a separately sourced
// reference rate. A refreshed price book must pass validate:data before use.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { getCatalogHealth, loadCatalog, verificationWindowDays } from '../src/data/catalog'
import {
  catalogSnapshotDate,
  staleVerificationRecords,
  validateCatalog,
} from '../src/data/validation'
import { pricingDates, withReferenceRate } from '../src/data/pricingDates'
import archive from '../src/data/catalog-archive.json'
import latest from '../src/data/reference-rate.json'

const now = new Date()
const history = loadCatalog()
assert.equal(verificationWindowDays, 30)
assert.equal(catalogSnapshotDate, archive.snapshot)
assert.deepEqual(
  validateCatalog(history),
  [],
  'The historical snapshot must pass every integrity check',
)
for (const filename of [
  'providers.json',
  'offers.json',
  'free-tiers.json',
  'sources.json',
  'exchange-rates.json',
  'scenarios.json',
] as const) {
  const hash = createHash('sha256')
    .update(readFileSync('src/data/' + filename))
    .digest('hex')
  assert.equal(hash, archive.sha256[filename], 'Changed historical data in ' + filename)
}
const expired = staleVerificationRecords(history, now)
const size = history.offers.length + history.freeTiers.length + history.exchangeRates.length
assert.equal(expired.length, size, 'Every archived input must be expired, not invalid or eligible')
const catalog = withReferenceRate(history, now)
const health = getCatalogHealth(catalog, now)
const dates = pricingDates(catalog, health, now)
assert.equal(health.invalidCount, 0)
assert.equal(dates.eligible, 0)
assert.equal(dates.eurWithRate, 0)
assert.equal(dates.stale, history.offers.length)
assert.equal(dates.staleFree, history.freeTiers.length)
assert.equal(dates.latest?.id, latest.rate.id)
assert.equal(
  dates.latestStatus,
  'current',
  'Refresh the independent ECB reference before a new release',
)
console.log(
  'ARCHIVE ONLY · ' +
    dates.today +
    ' UTC · ' +
    expired.length +
    ' frozen inputs expired, no live offers or EUR conversions. ECB reference ' +
    latest.rate.date +
    '.',
)
