import { formatLocale, t, tf } from '../i18n'
import type { FreeTier } from './catalog'

const units: Record<string, string> = {
  'USD credit': 'USD kredi',
  'instance-hours': 'sunucu saati',
  'storage-gb-month': 'GB-ay depolama',
  'vCore-seconds': 'vCore-saniye',
  'million requests': 'milyon istek',
  'GB-s': 'GB-saniye',
  'instance-month': 'sunucu-ay',
  'cluster-month': 'küme-ay',
  'GB-seconds': 'GB-saniye',
  'database-gb-month': 'GB-ay veritabanı',
  'OCPU-hours': 'OCPU-saat',
  'GB-hours': 'GB-saat',
  databases: 'veritabanı',
}

// Keep engine units stable, but show the actual number of requests in each locale.
export function quotaAmount({ quota }: FreeTier): string {
  if (quota.unit === 'million requests') {
    return tf('{0} istek', [(quota.amount * 1_000_000).toLocaleString(formatLocale)])
  }
  return `${quota.amount.toLocaleString(formatLocale)} ${t(units[quota.unit] ?? quota.unit)}`
}
