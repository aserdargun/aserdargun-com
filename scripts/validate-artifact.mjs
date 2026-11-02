import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import snapshot from '../content/active-snapshot.ts'
import { publicRouteUrls, siteOrigin } from '../src/routing/routes.ts'

const dist = resolve('dist')
for (const file of ['index.html', 'release.json', 'staticwebapp.config.json', 'robots.txt', 'sitemap.xml']) assert.ok(existsSync(resolve(dist, file)), `Missing dist/${file}`)

const config = JSON.parse(readFileSync(resolve(dist, 'staticwebapp.config.json'), 'utf8'))
assert.deepEqual(config.navigationFallback, { rewrite: '/index.html', exclude: ['/assets/*', '/*.json'] })
assert.deepEqual(config.routes.find((route) => route.route === '/'), { route: '/', redirect: '/en/pipeline', statusCode: 301 })
for (const header of ['Content-Security-Policy', 'Permissions-Policy', 'Referrer-Policy', 'X-Content-Type-Options', 'X-Frame-Options']) assert.ok(config.globalHeaders[header], `Missing ${header}`)
assert.doesNotMatch(config.globalHeaders['Content-Security-Policy'], /unsafe-inline|unsafe-eval/)

const release = JSON.parse(readFileSync(resolve(dist, 'release.json'), 'utf8'))
const expectedSha = process.env.GITHUB_SHA || execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
assert.equal(release.gitSha, expectedSha)
assert.equal(release.repository, 'aserdargun/ctx-aserdargun-com')
assert.equal(release.snapshotCutoff, snapshot.cutoff)
assert.equal(typeof release.workingTreeDirty, 'boolean')
assert.ok(!Number.isNaN(Date.parse(release.builtAt)), 'release builtAt is not a valid timestamp')

const assets = readdirSync(resolve(dist, 'assets'))
assert.ok(assets.some((file) => /^index-[A-Za-z0-9_-]+\.js$/.test(file)), 'Missing hashed JavaScript entry')
assert.ok(assets.some((file) => /^index-[A-Za-z0-9_-]+\.css$/.test(file)), 'Missing hashed CSS entry')
assert.ok(assets.some((file) => file.endsWith('.woff2')), 'Missing bundled WOFF2 fonts')

const html = readFileSync(resolve(dist, 'index.html'), 'utf8')
assert.match(html, /<div id="root"><\/div>/)
assert.match(html, /\/assets\/index-[A-Za-z0-9_-]+\.js/)

// The crawl surfaces must describe the routes the application actually serves.
// Without real files the host answers both addresses with the SPA shell, and
// a crawler reads an HTML document where it expects a sitemap.
const robots = readFileSync(resolve(dist, 'robots.txt'), 'utf8')
assert.match(robots, /^User-Agent: \*$/m)
assert.match(robots, /^Allow: \/$/m)
assert.match(robots, new RegExp(`^Sitemap: ${siteOrigin}/sitemap\\.xml$`, 'm'))

const sitemap = readFileSync(resolve(dist, 'sitemap.xml'), 'utf8')
assert.match(sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>$/m)
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])
assert.deepEqual(sitemapUrls, publicRouteUrls())
assert.ok(!sitemapUrls.includes(`${siteOrigin}/`), 'Sitemap must list routes, not the redirecting root')

console.log(`CTX artifact valid: ${assets.length} assets, release ${release.gitSha}, ${sitemapUrls.length} sitemap routes.`)
