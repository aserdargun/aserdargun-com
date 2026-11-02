import { describe, expect, it } from 'vitest'
import { canonicalUrl, isRouteSlug, locales, localizedPath, publicRouteUrls, routeSlugs, siteOrigin } from './routes'

describe('public route table', () => {
  it('names one address per locale and route', () => {
    expect(publicRouteUrls()).toHaveLength(locales.length * routeSlugs.length)
    expect(publicRouteUrls()).toEqual([
      'https://ctx.aserdargun.com/en/pipeline',
      'https://ctx.aserdargun.com/en/atlas',
      'https://ctx.aserdargun.com/en/patterns',
      'https://ctx.aserdargun.com/en/evidence',
      'https://ctx.aserdargun.com/en/about',
      'https://ctx.aserdargun.com/tr/pipeline',
      'https://ctx.aserdargun.com/tr/atlas',
      'https://ctx.aserdargun.com/tr/patterns',
      'https://ctx.aserdargun.com/tr/evidence',
      'https://ctx.aserdargun.com/tr/about',
    ])
  })

  it('never points a route at the redirecting root', () => {
    expect(publicRouteUrls().some((url) => url === siteOrigin || url === `${siteOrigin}/`)).toBe(false)
  })

  it('builds localized paths and canonical addresses from the same table', () => {
    expect(localizedPath('tr', 'patterns')).toBe('/tr/patterns')
    expect(canonicalUrl('tr', 'patterns')).toBe(`${siteOrigin}/tr/patterns`)
  })

  it('rejects unknown route segments', () => {
    expect(isRouteSlug('pipeline')).toBe(true)
    expect(isRouteSlug('pipelinex')).toBe(false)
    expect(isRouteSlug(undefined)).toBe(false)
  })
})
