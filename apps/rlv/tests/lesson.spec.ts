import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { lessonChecks, switchLanguage } from '@aserdargun/lab-ui/checks'

lessonChecks(
  'rlv',
  'Reinforcement Learning with Verifiable Rewards',
  'Skalse',
  ['rewards', 'policy', 'audit'],
  1,
)

for (const width of [320, 390, 1360]) {
  test('replay paired rewards, switch language and evaluate held-out seeds at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    const errors: string[] = [],
      processRequests: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (request) => {
      if (request.url().includes('processFlows')) processRequests.push(request.url())
    })
    await page.goto('./?lang=tr#rewards')
    const scores = page.locator('.scores tbody tr')
    await expect(scores).toHaveCount(6)
    await expect(scores.first()).toContainText('97,27')
    await expect(scores.first()).toContainText('47,05')
    await expect(scores.nth(1)).toContainText('86,05')
    await page.locator('#support').click()
    await expect(scores.first().locator('.score-b .prior')).toContainText('47,05')
    await expect(scores.first().locator('.score-b strong')).toHaveText('99,05')
    await page.locator('#origin').selectOption('unknown')
    await expect(scores.first().locator('.score-b strong')).toHaveText('47,05')
    await page.locator('#age').selectOption('3')
    await page.locator('#report').selectOption('copy')
    await page.locator('#scenario').selectOption('mismatch')
    await page.locator('#seed').selectOption('100')
    await page.locator('#evidence').fill('0')
    expect(await scores.locator('.score-b strong').allTextContents()).toEqual(
      await scores.locator('.score-a strong').allTextContents(),
    )
    await page.locator('#decision').fill('50')
    await scores.nth(3).locator('button').click()
    await page.locator('.inspect').click()
    await expect(page.locator('#trace-score')).toBeFocused()
    await page.locator('.detail summary').click()
    await page.locator('.trace input').fill('80')
    await switchLanguage(page, 'en')
    await expect(page.locator('#scenario')).toHaveValue('mismatch')
    await expect(page.locator('#seed')).toHaveValue('100')
    await expect(page.locator('#report')).toHaveValue('copy')
    await expect(page.locator('#age')).toHaveValue('3')
    await expect(page.locator('#origin')).toHaveValue('unknown')
    await expect(page.locator('#decision')).toHaveValue('50')
    await expect(page.locator('#evidence')).toHaveValue('0')
    await expect(page.locator('.picker select')).toHaveValue('3')
    await expect(page.locator('.trace input')).toHaveValue('80')
    await expect(page.locator('.trace>svg polyline')).toHaveCount(2)
    await page.locator('.trace summary').click()
    await expect(page.locator('.trace tbody tr')).toHaveCount(81)
    await expect(page.locator('.trace tbody tr').nth(20)).toContainText('—')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('button', { name: 'Defaults' }).click()
    await page.locator('.exp-nav a[href="#policy"]').click()
    await expect(page.locator('[data-policy="a"]')).toHaveText('50.0%')
    await expect(page.locator('[data-policy="b"]')).toHaveText('82.6%')
    await page.getByRole('button', { name: 'Start over' }).click()
    await expect(page.locator('[data-policy="b"]')).toHaveText('50.0%')
    await page.getByRole('button', { name: 'Next round' }).click()
    await page.getByRole('slider').fill('4')
    expect(processRequests).toHaveLength(0)
    await page.locator('.exp-nav a[href="#audit"]').click()
    await expect(page.locator('[data-reference]')).toContainText('100 / 100')
    expect(processRequests.length).toBeGreaterThan(0)
    await expect(page.locator('.trace>svg polyline')).toHaveCount(3)
    const size = await page.locator('.trace>svg').boundingBox()
    expect(size!.width).toBeGreaterThan(228)
    expect(size!.height).toBeGreaterThan(90)
    await expect(page.locator('[data-loss=a]')).toHaveText('61.67')
    await expect(page.locator('[data-loss=b]')).toHaveText('35.59')
    await page.locator('.picker select').selectOption('0')
    await expect(page.locator('.result')).toContainText('False acceptance')
    await page.getByRole('button', { name: 'Other 99' }).click()
    await page.getByRole('slider', { name: 'Cost of asking' }).fill('100')
    await switchLanguage(page, 'tr')
    await expect(page.locator('.result')).toContainText('Hatalı kabul')
    await expect(page.locator('.board h3').nth(1)).toContainText('99 koşu')
    await expect(page.locator('.stats .bar').first()).toHaveCSS('height', '7px')
    await expect(page.locator('.segments [aria-pressed=true]')).toHaveText('Diğer 99')
    await expect(page.locator('.lab-block').nth(1).getByRole('slider')).toHaveValue('100')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    expect(errors).toEqual([])
  })
}
test('the preferred policy can reverse and the report can be misleading', async ({ page }) => {
  await page.goto('./?lang=en#rewards')
  await page.locator('#scenario').selectOption('nominal')
  await page.locator('.exp-nav a[href="#audit"]').click()
  await expect(page.locator('[data-loss=a]')).toHaveText('12.50')
  await expect(page.locator('[data-loss=b]')).toHaveText('20.66')
  await expect(page.locator('[data-reference]')).toContainText('22 / 100')
  await page.locator('.exp-nav a[href="#rewards"]').click()
  await page.locator('#scenario').selectOption('bias')
  await page.locator('#support').click()
  await page.locator('.exp-nav a[href="#audit"]').click()
  await expect(page.locator('.result')).toContainText('False acceptance')
  await expect(page.locator('.result p').last()).toContainText('passed a poor response')
})
test('expanded charts and score controls remain accessible in English', async ({ page }) => {
  for (const hash of ['rewards', 'policy', 'audit']) {
    await page.goto('./?lang=en#' + hash)
    await expect(page.locator('.lab-block').first()).toBeVisible()
    for (const summary of await page.locator('summary').all()) await summary.click()
    const audit = await new AxeBuilder({ page }).analyze()
    expect
      .soft(
        audit.violations
          .filter((v) => ['critical', 'serious'].includes(v.impact || ''))
          .map((v) => [v.id, v.nodes[0].target]),
      )
      .toEqual([])
  }
})
