import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { publicRouteUrls, siteOrigin } from '../src/routing/routes'

const dist = resolve('dist')
mkdirSync(dist, { recursive: true })

const robots = ['User-Agent: *', 'Allow: /', '', `Sitemap: ${siteOrigin}/sitemap.xml`, ''].join('\n')
writeFileSync(resolve(dist, 'robots.txt'), robots)

const urls = publicRouteUrls()
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map((url) => ['  <url>', `    <loc>${url}</loc>`, '  </url>'].join('\n')),
  '</urlset>',
  '',
].join('\n')
writeFileSync(resolve(dist, 'sitemap.xml'), sitemap)

console.log(`CTX crawl surfaces written: robots.txt and sitemap.xml with ${urls.length} routes.`)
