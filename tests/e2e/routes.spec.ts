import { expect, test } from '@playwright/test'

const headings = {
  en: {
    pipeline: 'Build the context, not just the prompt.',
    atlas: 'Choose by constraint, not fashion.',
    patterns: 'Compose a system, then test its seams.',
    evidence: 'Every claim keeps its receipt.',
    about: 'Context is infrastructure.',
  },
  tr: {
    pipeline: 'Yalnızca istemi değil, bağlamı kur.',
    atlas: 'Modaya göre değil, kısıta göre seç.',
    patterns: 'Sistemi kur, ardından birleşim noktalarını sına.',
    evidence: 'Her iddianın dayanağı kayıtlıdır.',
    about: 'Bağlam bir altyapıdır.',
  },
} as const

for (const [locale, routes] of Object.entries(headings)) {
  for (const [route, heading] of Object.entries(routes)) {
    test(`${locale}/${route} renders its localized product surface`, async ({ page }) => {
      await page.goto(`/${locale}/${route}`)
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
      await expect(page.locator('main')).toHaveCount(1)
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://ctx.aserdargun.com/${locale}/${route}`)
      await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `https://ctx.aserdargun.com/${locale}/${route}`)
    })
  }
}

test('serves real crawl surfaces instead of the application shell', async ({ request }) => {
  const robots = await request.get('/robots.txt')
  expect(robots.status()).toBe(200)
  expect(robots.headers()['content-type']).toContain('text/plain')
  expect(await robots.text()).toContain('Sitemap: https://ctx.aserdargun.com/sitemap.xml')

  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.status()).toBe(200)
  expect(sitemap.headers()['content-type']).toContain('xml')
  const body = await sitemap.text()
  expect(body).toContain('<loc>https://ctx.aserdargun.com/en/pipeline</loc>')
  expect(body).toContain('<loc>https://ctx.aserdargun.com/tr/about</loc>')
  expect(body).not.toContain('<loc>https://ctx.aserdargun.com/</loc>')
})

test('locale switch preserves route and query state', async ({ page }) => {
  await page.goto('/en/pipeline?stage=memory&method=working-memory')
  await page.getByRole('link', { name: 'Türkçe' }).click()
  await expect(page).toHaveURL(/\/tr\/pipeline\?stage=memory&method=working-memory/)
  await expect(page.getByRole('heading', { level: 2, name: 'Bellek' })).toBeVisible()
})
