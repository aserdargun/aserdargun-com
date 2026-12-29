import type { Locale } from '../research/schema'
import { canonicalUrl, locales, siteOrigin, type RouteSlug } from '../routing/routes'

const openGraphLocale: Record<Locale, string> = { en: 'en_US', tr: 'tr_TR' }

function upsertMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector)
  if (!element) {
    element = document.createElement('meta')
    document.head.appendChild(element)
  }
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
}

function upsertLink(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLLinkElement>(selector)
  if (!element) {
    element = document.createElement('link')
    document.head.appendChild(element)
  }
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value)
}

function removeHead(selector: string) {
  document.head.querySelector(selector)?.remove()
}

/**
 * Keeps the crawler-facing metadata in step with the route that is on screen.
 *
 * The shipped document carries a single static canonical URL for the whole
 * application, so every one of the ten public pages used to claim to be the
 * homepage. Each route now states its own address, points at its sibling
 * translation, and the not-found route asks to be left out of the index.
 */
export function applyPageMetadata({
  locale,
  slug,
  pathname,
  description,
}: {
  locale: Locale
  slug: RouteSlug | null
  pathname: string
  description: string
}) {
  upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description })

  if (!slug) {
    removeHead('link[rel="canonical"]')
    removeHead('link[rel="alternate"][hreflang]')
    upsertMeta('meta[name="robots"]', { name: 'robots', content: 'noindex, follow' })
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: `${siteOrigin}${pathname}` })
    return
  }

  removeHead('meta[name="robots"]')
  const canonical = canonicalUrl(locale, slug)
  upsertLink('link[rel="canonical"]', { rel: 'canonical', href: canonical })
  for (const alternate of locales) {
    upsertLink(`link[rel="alternate"][hreflang="${alternate}"]`, {
      rel: 'alternate',
      hreflang: alternate,
      href: canonicalUrl(alternate, slug),
    })
  }
  upsertLink('link[rel="alternate"][hreflang="x-default"]', {
    rel: 'alternate',
    hreflang: 'x-default',
    href: canonicalUrl('en', slug),
  })
  upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonical })
  upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: openGraphLocale[locale] })
  upsertMeta('meta[property="og:locale:alternate"]', {
    property: 'og:locale:alternate',
    content: openGraphLocale[locales.find((candidate) => candidate !== locale)!],
  })
}
