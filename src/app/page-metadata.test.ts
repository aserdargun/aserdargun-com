import { afterEach, describe, expect, it } from 'vitest'
import { applyPageMetadata } from './page-metadata'

function head(): HTMLHeadElement {
  return document.head
}

afterEach(() => {
  head().querySelectorAll('link[rel="canonical"], link[rel="alternate"], meta[name="robots"], meta[property="og:url"], meta[property="og:locale"], meta[property="og:locale:alternate"], meta[property="og:description"]').forEach((element) => element.remove())
})

describe('page metadata', () => {
  it('states the route address instead of the homepage', () => {
    applyPageMetadata({ locale: 'en', slug: 'atlas', pathname: '/en/atlas', description: 'Atlas description.' })
    expect(head().querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/en/atlas')
    expect(head().querySelector('meta[property="og:url"]')).toHaveAttribute('content', 'https://ctx.aserdargun.com/en/atlas')
  })

  it('points at the sibling translation of the same route', () => {
    applyPageMetadata({ locale: 'tr', slug: 'atlas', pathname: '/tr/atlas', description: 'Atlas açıklaması.' })
    expect(head().querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/tr/atlas')
    expect(head().querySelector('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/en/atlas')
    expect(head().querySelector('link[rel="alternate"][hreflang="tr"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/tr/atlas')
    expect(head().querySelector('link[rel="alternate"][hreflang="x-default"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/en/atlas')
    expect(head().querySelector('meta[property="og:locale"]')).toHaveAttribute('content', 'tr_TR')
    expect(head().querySelector('meta[property="og:locale:alternate"]')).toHaveAttribute('content', 'en_US')
  })

  it('keeps one canonical address when the route changes', () => {
    applyPageMetadata({ locale: 'en', slug: 'atlas', pathname: '/en/atlas', description: 'Atlas description.' })
    applyPageMetadata({ locale: 'en', slug: 'evidence', pathname: '/en/evidence', description: 'Evidence description.' })
    expect(head().querySelectorAll('link[rel="canonical"]')).toHaveLength(1)
    expect(head().querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/en/evidence')
  })

  it('asks the not-found route to stay out of the index', () => {
    applyPageMetadata({ locale: 'en', slug: null, pathname: '/en/missing', description: 'Not found.' })
    expect(head().querySelector('link[rel="canonical"]')).toBeNull()
    expect(head().querySelector('meta[name="robots"]')).toHaveAttribute('content', 'noindex, follow')
    expect(head().querySelector('meta[property="og:url"]')).toHaveAttribute('content', 'https://ctx.aserdargun.com/en/missing')
  })

  it('drops the noindex request once a real route is shown again', () => {
    applyPageMetadata({ locale: 'en', slug: null, pathname: '/en/missing', description: 'Not found.' })
    applyPageMetadata({ locale: 'en', slug: 'pipeline', pathname: '/en/pipeline', description: 'Pipeline description.' })
    expect(head().querySelector('meta[name="robots"]')).toBeNull()
    expect(head().querySelector('link[rel="canonical"]')).toHaveAttribute('href', 'https://ctx.aserdargun.com/en/pipeline')
  })
})
