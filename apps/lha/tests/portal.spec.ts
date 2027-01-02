import { expect, test } from '@playwright/test'

// The standalone Vite server has no parent pages. The same suite also runs
// against a composed preview or either deployed catalog with LAB_BASE_URL.
if (process.env.LAB_BASE_URL) {
  for (const lang of ['en', 'tr'])
    for (const width of [390, 1440]) {
      test.describe('portal ' + lang + ' ' + width, () => {
        test.use({
          viewport: { width, height: width === 390 ? 844 : 1000 },
          isMobile: width === 390,
          hasTouch: width === 390,
        })
        test('open the agent branch, switch to the flow and find LHA in both directories', async ({ page }) => {
          test.setTimeout(65000)
          const root = lang === 'tr' ? '/tr/' : '/'
          const destination = '/lha/?lang=' + lang
          const terms = ['LHA', 'vardiya', 'uzun süreli görev', 'long horizon', 'shift handover']
          await page.goto(root + '#learning', { waitUntil: 'domcontentloaded' })
          await page.evaluate(() => document.fonts.ready)
          for (const view of ['learning', 'flow']) {
            if (view === 'flow') await page.locator('label:has(input[value=flow])').click()
            const link = page.locator(
              (view === 'learning' ? '[data-topic=agents] ' : '') +
                '[data-' +
                view +
                '-app=lha][data-learning-parent=hns]',
            )
            await expect(link).toBeVisible()
            const address = new URL((await link.getAttribute('href'))!, page.url())
            expect(address.pathname + address.search).toBe(destination)
            // The Worker mirrors the canonical production URLs. Keep checks for
            // that host self-contained, without navigating to a different release.
            if (address.origin === new URL(page.url()).origin) {
              const popup = page.waitForEvent('popup')
              await link.click()
              const tab = await popup
              await expect(tab.locator('.workbench')).toBeVisible({ timeout: 15000 })
              await expect(tab.locator('html')).toHaveAttribute('lang', lang)
              await tab.close()
            }
          }
          await page.goto(root + 'applications/', { waitUntil: 'domcontentloaded' })
          const entry = page.locator('[data-app-code=lha][data-app-parent=hns] a[href$="' + destination + '"]')
          for (const term of terms) {
            await page.locator('[data-app-search]').fill(term)
            await expect(entry).toBeVisible()
          }
          await page.goto(root + 'journey/', { waitUntil: 'domcontentloaded' })
          await expect(page.locator('[data-practice-lab=lha] a[href$="' + destination + '"]')).toBeVisible()
          await page.goto(destination, { waitUntil: 'domcontentloaded' })
          const bar = page.locator('aserdargun-nav')
          await expect(bar.locator('.home')).toHaveAttribute('href', root)
          await bar.locator('button').click()
          for (const term of terms) {
            await bar.getByRole('searchbox').fill(term)
            await expect(bar.locator('.list a[href="' + destination + '"]')).toBeVisible()
          }
        })
      })
    }
}
