import { expect, test } from '@playwright/test'
import { catalogSnapshotDate } from '../src/data/snapshot'

for (const lang of ['tr', 'en']) {
  test(
    lang + ' · all published terms show eligibility, duration, source and billing limits',
    async ({ page }) => {
      await page.clock.setFixedTime(new Date(catalogSnapshotDate + 'T10:00:00Z'))
      await page.setViewportSize({ width: 390, height: 844 })
      await page.goto('/?lang=' + lang + '#ucretsiz-katmanlar')
      const buttons = page.locator('.free-tier-guide__provider')
      await expect(buttons).toHaveCount(4)
      const counts = [7, 6, 5, 5]
      for (const [index, count] of counts.entries()) {
        await buttons.nth(index).click()
        const records = page.locator('.free-tier-guide__record')
        await expect(records).toHaveCount(count)
        await expect(records.locator('[data-status=current]')).toHaveCount(count)
        await expect(records.locator('.source-link[href^="https://"]')).toHaveCount(count)
        for (const el of await records.all()) {
          await expect(el.locator('dd')).toHaveCount(8)
          await expect(el.locator('a time').first()).toHaveAttribute(
            'datetime',
            catalogSnapshotDate,
          )
        }
        if (index < 2) {
          await expect(records.first()).toContainText(
            String(index === 0 ? 30 : 90) + (lang === 'tr' ? ' gün' : ' days'),
          )
        }
        if (index === 0)
          await expect(records.filter({ hasText: /250[.,]000/ }).first()).toBeVisible()
        if (index === 3) await expect(records.filter({ hasText: /1[.,]500/ }).first()).toBeVisible()
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
      }
    },
  )
}
