import { test, expect, type Page } from '@playwright/test'
import { AxeBuilder } from '@axe-core/playwright'

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
  expect(await page.locator('.plot').evaluate((svg) => svg.getBoundingClientRect().width)).toBeGreaterThan(
    210,
  )
}

for (const lang of ['tr', 'en']) {
  const tr = lang === 'tr'
  for (const width of [390, 1440]) {
    test.describe(lang + ' · ' + width, () => {
      test.use({ viewport: { width, height: 900 }, hasTouch: width < 500, isMobile: width < 500 })
      test('same forecasts, different targets, seeds, horizons and language', async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (e) => {
          if (e.type() === 'error') errors.push(e.text())
        })
        await page.goto('?lang=' + lang)
        await expect(page.locator('html')).toHaveAttribute('lang', lang)
        const winner = page.locator('[data-best]')
        await expect(winner).toHaveAttribute('data-best', 'last')
        await expect(page.locator('[data-method=chronos] td').nth(1)).toHaveText(tr ? '2,038' : '2.038')
        await expect(page.locator('.bars b')).toHaveText(['100 / 100', '0 / 100', '1 / 100', '22 / 100'])
        const forecasts = () =>
          page
            .locator(
              '[data-series=last] polyline, [data-series=chronos] polyline, [data-series=twin] polyline',
            )
            .evaluateAll((lines) => lines.map((line) => line.getAttribute('points')))
        await fits(page)
        const points = await forecasts()
        expect(points).toHaveLength(3)
        const pump = page.getByRole('button', { name: tr ? 'Süreç debisi' : 'Process flow', exact: true })
        if (width < 500) await pump.tap()
        else await pump.click()
        await expect(winner).toHaveAttribute('data-best', 'twin')
        expect(await forecasts()).toEqual(points)
        await expect(page.locator('[data-method=twin] td').nth(1)).toContainText(tr ? '0,000124' : '0.000124')
        await page.locator('[data-scenario=mismatch]').click()
        await page.locator('.example').click()
        await expect(page.locator('#seed')).toHaveValue('45')
        await expect(winner).toHaveAttribute('data-best', 'last')
        await page.locator('.target button').first().click()
        await expect(winner).toHaveAttribute('data-best', 'chronos')
        await page.locator('.horizon button').first().click()
        await expect(page.locator('.bars b')).toHaveText(['100 / 100', '0 / 100', '8 / 100', '37 / 100'])
        await page.locator('.stepper button').last().click()
        await page.locator('.target button').last().click()
        const other = tr ? 'en' : 'tr'
        const bar = page.locator('aserdargun-nav')
        if (await bar.count()) await bar.locator('[hreflang=' + other + ']').click()
        else await page.locator('.lang-switch [lang=' + other + ']').click()
        await expect(page.locator('html')).toHaveAttribute('lang', other)
        await expect(page.locator('h1')).toContainText(tr ? 'pump flow' : 'Pompanın')
        await expect(page).toHaveURL(
          (url) =>
            url.searchParams.get('lang') === other &&
            url.searchParams.get('scenario') === 'mismatch' &&
            url.searchParams.get('target') === 'process' &&
            url.searchParams.get('seed') === '46' &&
            url.searchParams.get('horizon') === '10',
        )
        await page.reload()
        await expect(page.locator('#seed')).toHaveValue('46')
        await expect(page.locator('.target button').last()).toHaveAttribute('aria-pressed', 'true')
        await page.locator('.controls>label select').selectOption('resistance')
        await page.locator('.horizon button').last().click()
        await expect(page.locator('tbody td:last-child')).toHaveText(['50', '50', '0'])
        await page.locator('#seed').selectOption('100')
        await expect(page.locator('.stepper button').last()).toBeDisabled()
        await page.locator('summary').click()
        await expect(page.locator('details code')).toHaveText('b2a474ce261ca45f27a2113e01fc731cf34f9095')
        await fits(page)
        expect(errors).toEqual([])
      })
      test('keyboard timeline, visibility, context exercise and accessibility', async ({ page }) => {
        await page.goto('?lang=' + lang + '&scenario=nominal')
        const time = page.locator('.timeline')
        await time.press('Home')
        await expect(time).toHaveAttribute('aria-valuetext', /^0 s/)
        await time.press('ArrowRight')
        await expect(time).toHaveValue('1')
        await time.press('End')
        await expect(page.locator('.values span')).toHaveCount(4)
        await page.locator('.play').click()
        await expect.poll(() => time.inputValue()).not.toBe('80')
        await page.locator('.play').click()
        await page.locator('.legend button').last().click()
        await expect(page.locator('[data-series=twin]')).toHaveCount(0)
        await fits(page)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        const guide = page.locator('header>.action')
        await guide.click()
        const window = page.locator('.exercise input')
        const prev = await page.locator('output').textContent()
        await window.press('End')
        await expect(window).toHaveValue('21')
        await expect(page.locator('output')).not.toHaveText(prev!)
        expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([])
        await window.press('Escape')
        await expect(guide).toBeFocused()
      })
    })
  }
}
test('reject incomplete forecasts, then recover on reload', async ({ page }) => {
  await page.route('**/predictions.json', (route) => route.fulfill({ json: [] }), { times: 1 })
  await page.goto('?lang=en')
  await expect(page.getByRole('alert')).toContainText('incomplete')
  await expect(page.locator('table')).toHaveCount(0)
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('table')).toBeVisible()
})

test('a hidden chart keeps valid geometry until its next visible layout', async ({ page }) => {
  await page.goto('?lang=en&horizon=10')
  const plot = page.locator('.plot')
  await plot.waitFor()
  await plot.evaluate(async (svg) => {
    svg.style.display = 'none'
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  expect(
    await plot
      .locator('rect')
      .evaluateAll((rects) => rects.every((r) => Number(r.getAttribute('width')) > 0)),
  ).toBe(true)
  await plot.evaluate((svg) => svg.style.removeProperty('display'))
  await fits(page)
})
