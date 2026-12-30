import { catalogSnapshotDate } from '../src/data/snapshot'
import reference from '../src/data/reference-rate.json' with { type: 'json' }
import offers from '../src/data/offers.json' with { type: 'json' }
import { expect, test } from '@playwright/test'

for (const language of ['tr', 'en']) {
  test(
    language + ' · observe the quote, rate and build separately, then compare verified prices',
    async ({ page }) => {
      const tr = language === 'tr'
      await page.clock.setFixedTime(new Date(catalogSnapshotDate + 'T12:00:00Z'))
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/?lang=' + language)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page.locator('.hero__trust time')).toHaveCount(4)
      await expect(page.locator('.hero__status')).toContainText('41')
      await expect(page.locator('.hero__trust a')).toContainText(reference.rate.rate.toLocaleString(tr ? 'tr-TR' : 'en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 }) + ' USD')
      await expect(page.locator('.hero__trust a')).toHaveAttribute('href', reference.source.url)
      await page.locator('a.button[href="#kur-deneyi"]').click()
      await page.locator('[data-fx="2026-10-27"]').click()
      const feedback = page.locator('.lesson-feedback')
      await expect(feedback).toHaveAttribute('data-result', 'retry')
      await page.locator('[data-age="30"]').click()
      await page.locator('[data-fx="2026-10-13"]').click()
      await expect(feedback).toContainText(tr ? '111,88 USD' : '111.88 USD')
      await page.locator('.lesson-amount input').press('ArrowRight')
      await expect(feedback).toContainText(tr ? '123,07 USD' : '123.07 USD')
      await page.locator('.language-switch a[lang="' + (tr ? 'en' : 'tr') + '"]').click()
      await expect(feedback).toContainText(tr ? '123.07 USD' : '123,07 USD')
      await page.reload()
      await expect
        .poll(() =>
          page
            .locator('#kur-deneyi')
            .evaluate((node) => Math.abs(node.getBoundingClientRect().top)),
        )
        .toBeLessThan(40)
      await page.locator('[data-age="31"]').click()
      await page.locator('[data-fx="none"]').click()
      await expect(feedback).toHaveAttribute('data-result', 'correct')
      await expect(feedback.locator('.lesson-formula')).toHaveCount(0)
      await page.locator('.lesson-actions button').click()
      await expect(feedback).toHaveAttribute('data-result', 'ready')
      await page.locator('.lesson-actions a').click()
      await expect(page.locator('.price-scope')).toHaveCount(2)
      await page.locator('.offer-explorer header button').click()
      await page.locator('.archive-count button').click()
      await expect(page.locator('[data-offer]')).toHaveCount(41)
      await expect(page.locator('.decision-summary__featured').first()).toBeVisible()
      await expect(page.locator('[data-offer] [data-status=stale]')).toHaveCount(0)
      await expect(page.locator('[data-offer="aws-lightsail-linux-4gb-frankfurt"]')).toContainText(
        '$' + offers.find(o => o.id === 'aws-lightsail-linux-4gb-frankfurt')!.prices[0]!.price.toFixed(2),
      )
      const cpx = page.locator('[data-offer="hetzner-cpx22-nuremberg"]')
      await cpx.locator('summary').click()
      await expect(cpx).toContainText(catalogSnapshotDate)
      await expect(cpx).toContainText('€' + offers.find(o => o.id === 'hetzner-cpx22-nuremberg')!.prices[0]!.monthlyCap!.toFixed(2))
      await expect(cpx).toContainText(reference.rate.date)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    },
  )
}

test('direct links land on dated evidence after React mounts the page', async ({ page }) => {
  for (const id of ['kur-deneyi', 'sonuclar', 'karsilastirma']) {
    await page.goto('/?lang=en&test=' + id + '#' + id)
    await expect
      .poll(() =>
        page.locator('#' + id).evaluate((node) => Math.abs(node.getBoundingClientRect().top)),
      )
      .toBeLessThan(80)
  }
})
