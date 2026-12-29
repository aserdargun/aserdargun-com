import { expect, test } from '@playwright/test'

test('Security Brief opens the selected trust boundary', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })
  await page.goto('/en')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What can an AI agent do?')
  await page.getByRole('link', { name: 'Inspect the trust path' }).click()
  await page.getByRole('button', { name: /^05 Authorization/i }).click()
  await expect(page).toHaveURL(/\/en\/trust-path\?node=authorization$/)
  await expect(page.getByRole('heading', { name: 'Authorization' })).toBeVisible()
  expect(errors).toEqual([])
})

test('mobile Trust Path has no page overflow and full-size targets', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/en/trust-path')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true)
  const buttons = await page.locator('.trust-path button').all()
  expect(buttons).toHaveLength(11)
  for (const button of buttons) expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44)
})

test('Turkish controls use the mobile record view without losing fields', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-chromium', 'mobile-only assertion')
  await page.goto('/tr/controls?assurance=proven')
  await expect(page.locator('.mobile-control-records')).toBeVisible()
  await expect(page.locator('.control-matrix')).toBeHidden()
  await expect(page.locator('.mobile-control-records').getByRole('heading', { name: 'Açık araç izin listesi' })).toBeVisible()
  await expect(page.locator('.mobile-control-records').getByText('Kanıtlandı').first()).toBeVisible()
})

for (const locale of ['tr', 'en']) {
  test(`brief fits the first phone screen and keeps the full research update in ${locale}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 })
    await page.goto('/' + locale)
    await page.evaluate(() => document.fonts.ready)
    const heading = page.locator('.brief-hero h1')
    expect(await heading.evaluate(el => el.offsetHeight)).toBeLessThan(150)
    await expect(page.locator('.primary-action').first()).toBeInViewport({ ratio: 1 })
    const update = page.locator('.brief-update')
    await expect(update.locator('p').first()).toBeHidden()
    await update.locator('summary').click()
    await expect(update.locator('p').first()).toBeVisible()
    await expect(update).toContainText('834f3f0')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  })
}
