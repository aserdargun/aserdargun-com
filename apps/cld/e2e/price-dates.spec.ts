import { expect, test } from '@playwright/test'

for (const language of ['tr', 'en']) {
  test(
    language + ' · observe the quote, rate and build separately, then explore the archive',
    async ({ page }) => {
      const tr = language === 'tr'
      await page.clock.setFixedTime(new Date('2026-12-30T12:00:00Z'))
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/?lang=' + language)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await expect(page.locator('.hero__trust time')).toHaveCount(5)
      await expect(page.locator('.hero__status')).toContainText('41')
      await expect(page.locator('.hero__trust a')).toContainText(tr ? '1,0662 USD' : '1.0662 USD')
      await expect(page.locator('.hero__trust a')).toHaveAttribute('href', /startPeriod=2026-12-29/)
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
      await expect(page.locator('.decision-summary__featured')).toHaveCount(0)
      await expect(page.locator('.comparison-table')).not.toContainText(/Sıralanabilir|Rankable/)
      // An archived flat monthly unit is still visible in the evidence.
      // The modeled total column must have no active amount in any row.
      await expect(page.locator('[data-offer] .data-table__numeric')).toHaveText(
        Array(41).fill(tr ? 'Archived price' : 'Arşiv fiyatı'),
      )
      await expect(page.locator('[data-offer="aws-lightsail-linux-4gb-frankfurt"]')).toContainText(
        '$24.00',
      )
      await expect(page.locator('[data-offer="hetzner-cx23-nuremberg"]')).toContainText(
        '2026-10-13',
      )
      await expect(page.locator('.comparison-table')).not.toContainText(/1[.,]0662 USD/)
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
