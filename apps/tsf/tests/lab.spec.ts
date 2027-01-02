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
        await page.locator('[data-scope=original]').click()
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
            url.searchParams.get('scope') === 'original' &&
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
        await expect(page.locator('details code')).toHaveText([
          'b2a474ce261ca45f27a2113e01fc731cf34f9095',
          '1d952420fba87f3c6dee4f240de0f1a0fbc790e3',
          '30f43ff08c8494f4943ae1521e9d4e94a0fbb389',
        ])
        await expect(page.locator('a[download]')).toHaveCount(4)
        await fits(page)
        expect(errors).toEqual([])
      })
      test('compare three medians with each other and both baselines', async ({ page }) => {
        await page.goto('?lang=' + lang)
        const buttons = page.locator('.scope button')
        await expect(buttons.first()).toHaveAttribute('aria-pressed', 'true')
        await expect(page.locator('[data-method]')).toHaveCount(5)
        await expect(page.locator('.bars b')).toHaveText(['100 / 100', '0 / 100', '1 / 100', '32 / 100'])
        await expect(page.locator('[data-best]')).toHaveAttribute('data-best', 'last')
        await expect(page.locator('.matrix tbody tr')).toHaveCount(8)
        const separator = (n: string) => (tr ? n.replace('.', ',') : n)
        await expect(page.locator('[data-row=bias-sensor] td').nth(1)).toContainText(separator('−0.686'))
        await expect(page.locator('[data-row=bias-process] td').last()).toContainText(separator('+2.150'))
        const lines = () =>
          page
            .locator(
              '[data-series=chronos] polyline,[data-series=timesfm] polyline,[data-series=moirai] polyline',
            )
            .evaluateAll((items) => items.map((i) => i.getAttribute('points')))
        const original = await lines()
        expect(new Set(original).size).toBe(3)
        await buttons.nth(1).click()
        await expect(page.locator('[data-method]')).toHaveCount(3)
        await expect(page.locator('.bars b')).toHaveText(['100 / 100', '0 / 100', '1 / 100', '27 / 100'])
        const winner = page.locator('[data-best]')
        await expect(winner).toHaveAttribute('data-best', 'moirai')
        await expect(page.locator('.score-table tbody td:last-child')).toHaveText(['0', '15', '85'])
        await expect(page.locator('[data-method=moirai] td').nth(1)).toContainText(separator('0.750'))
        await expect(page.locator('.legend button')).toHaveText(['Chronos P50', 'TimesFM P50', 'Moirai P50'])
        await page.locator('[data-method=timesfm] .show-win').click()
        await expect(page.locator('#seed')).toHaveValue('3')
        await expect(winner).toHaveAttribute('data-best', 'timesfm')
        await page.locator('#seed').selectOption('1')
        const legend = page.locator('[data-line=moirai]')
        await legend.click()
        await expect(page.locator('[data-series=moirai]')).toHaveCount(0)
        await expect(winner).toHaveAttribute('data-best', 'moirai')
        await legend.click()
        const cell = page.locator('[data-row=bias-process] button')
        if (width < 500) await cell.tap()
        else await cell.click()
        await expect(page.locator('#forecast')).toBeFocused()
        await expect(winner).toHaveAttribute('data-best', 'chronos')
        await expect(page.locator('.score-table tbody td:last-child')).toHaveText(['91', '9', '0'])
        await expect(page.locator('[data-method=timesfm] td').nth(1)).toContainText(separator('4.663'))
        expect(await lines()).toEqual(original)
        await expect(page).toHaveURL(
          (url) => url.searchParams.get('scope') === 'models' && url.searchParams.get('target') === 'process',
        )
        await page.reload()
        await expect(buttons.nth(1)).toHaveAttribute('aria-pressed', 'true')
        await page.locator('[data-row=mismatch-sensor] button').click()
        await page.locator('.example').click()
        await expect(page.locator('#seed')).toHaveValue('59')
        await page.locator('.horizon button').nth(1).click()
        await expect(page.locator('.bars b')).toHaveText(['100 / 100', '0 / 100', '0 / 100', '37 / 100'])
        await fits(page)
      })
      test('keyboard timeline, visibility, context exercise and accessibility', async ({ page }) => {
        await page.goto('?lang=' + lang + '&scenario=nominal')
        const time = page.locator('.timeline')
        await time.press('Home')
        await expect(time).toHaveAttribute('aria-valuetext', /^0 s/)
        await time.press('ArrowRight')
        await expect(time).toHaveValue('1')
        await time.press('End')
        await expect(page.locator('.values span')).toHaveCount(6)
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
  await expect(page.locator('.score-table')).toBeVisible()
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
