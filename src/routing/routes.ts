import type { Locale } from '../research/schema'

export const routeSlugs = ['pipeline', 'atlas', 'patterns', 'evidence', 'about'] as const
export type RouteSlug = (typeof routeSlugs)[number]

export const locales = ['en', 'tr'] as const satisfies readonly Locale[]

export const siteOrigin = 'https://ctx.aserdargun.com'

export function isRouteSlug(value: string | undefined): value is RouteSlug {
  return routeSlugs.includes(value as RouteSlug)
}

export function localizedPath(locale: Locale, slug: RouteSlug): string {
  return `/${locale}/${slug}`
}

export function canonicalUrl(locale: Locale, slug: RouteSlug): string {
  return `${siteOrigin}${localizedPath(locale, slug)}`
}

// The route table is the single source of truth for the surfaces a crawler
// reads: the document metadata, the sitemap, and the artifact contract all
// enumerate the same ten public pages.
export function publicRouteUrls(): string[] {
  return locales.flatMap((locale) => routeSlugs.map((slug) => canonicalUrl(locale, slug)))
}
