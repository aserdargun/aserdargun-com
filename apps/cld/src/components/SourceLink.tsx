import { t } from '../i18n'
import { ExternalLink } from 'lucide-react'
import type { Source } from '../domain/catalog'

interface SourceLinkProps {
  sourceId: string
  sources: readonly Source[]
}

export function SourceLink({ sourceId, sources }: SourceLinkProps) {
  const source = sources.find((candidate) => candidate.id === sourceId)

  if (!source) {
    return <span className="source-link source-link--missing">{t('Doğrulanamadı')}</span>
  }

  if (source.id === 'hetzner-price-adjustment') {
    return (
      <span className="source-link">
        {t('Eski fiyat duyurusu artık açılmıyor.')}{' '}
        <a href="https://www.hetzner.com/cloud/" target="_blank" rel="noreferrer">
          {t('Sağlayıcının ürün sayfası')} ↗
        </a>
      </span>
    )
  }

  return (
    <a className="source-link" href={source.url} target="_blank" rel="noopener noreferrer">
      <span>{source.title}</span>
      <time
        dateTime={source.accessedAt}
        data-label={t('Erişim')}
        aria-label={t('Erişim') + ' ' + source.accessedAt}
      >
        {source.accessedAt}
      </time>
      <ExternalLink aria-hidden="true" size={15} strokeWidth={1.9} />
    </a>
  )
}
