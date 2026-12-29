import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test.beforeEach(async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type())) errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(String(r.status()) + ' ' + r.url())
  })
  Object.assign(page, { errors })
})
test.afterEach(async ({ page }) => {
  expect((page as typeof page & { errors: string[] }).errors).toEqual([])
})

test('the mask can be removed, restored, guessed and changed in three scenes', async ({ page }) => {
  await page.goto('./?lang=tr')
  await expect(page).toHaveTitle(/JEPA Lab/)
  await expect(page.locator('.stage .patch')).toBeVisible()
  await page.getByRole('button', { name: 'Ağaç' }).click()
  await expect(page.getByRole('status')).toContainText('İpucuna bakalım')
  await page.getByRole('button', { name: 'Maskeyi geri koy' }).click()
  for (const name of ['Vagon', 'Yelken', 'Sepet']) {
    await page.getByRole('button', { name }).click()
    await expect(page.getByRole('status')).toContainText('Doğru')
    await expect(page.locator('.stage .patch')).toHaveCount(0)
    await page.getByRole('button', { name: 'Sonraki görsel' }).click()
    await expect(page.locator('.stage .patch')).toBeVisible()
  }
  await page.getByRole('button', { name: 'Maskeyi kaldır' }).click()
  await expect(page.getByRole('status')).toContainText('Vagon')
})
test('depth, lesson, quiz and language switch retain context', async ({ page }) => {
  await page.goto('./')
  await page.getByRole('button', { name: 'İleri', exact: true }).click()
  await expect(page.locator('.lessonRow')).toContainText('L₂')
  await page.locator('header a[href="#guide"]').click()
  await page.getByRole('button', { name: '4. Hata' }).click()
  await expect(page.locator('.guide')).toContainText('LeJEPA')
  await page.getByRole('button', { name: 'Tahmin ve hedef temsillerini' }).click()
  await page.locator('header select').selectOption('en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await expect(page.getByRole('status')).toContainText('Correct')
  await expect(page).toHaveURL(/lang=en#guide/)
  await page.reload()
  await expect(page.locator('h1')).toHaveText('How it works')
})
test('image descriptors from pixels, keyboard navigation, and mask reset', async ({ page }) => {
  await page.goto('./?lang=en#image')
  const center = page.getByRole('button', { name: 'Row 3, column 4' })
  await center.focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('button', { name: 'Row 3, column 3' })).toBeFocused()
  await page.getByRole('button', { name: 'Compare with target' }).click()
  await expect(page.locator('.metrics')).toContainText(/Mean absolute error 0\./)
  const initial = await page.locator('.metrics').innerText()
  await page.getByRole('button', { name: 'Boat' }).click()
  await page.getByRole('button', { name: 'Compare with target' }).click()
  expect(await page.locator('.metrics').innerText()).not.toEqual(initial)
  await expect(page.locator('.metrics')).not.toContainText('NaN')
})
test('training lowers test error but an unexpected stop remains hard', async ({ page }) => {
  await page.goto('./?lang=en#motion')
  await page.getByRole('button', { name: 'Train model' }).click()
  await page.getByRole('button', { name: 'Pause' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(page.locator('.chart p')).toContainText('200 / 200', { timeout: 12000 })
  await expect(page.locator('.chart h3')).toContainText('0.000')
  await page.getByRole('checkbox').check()
  await expect(page.locator('.chart h3')).toContainText('3.000')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.locator('.chart p')).toContainText('step 0 / 200')
})
test('applying a plan changes state and replans', async ({ page }) => {
  await page.goto('./?lang=en#action')
  await page.locator('.plans button').first().click()
  await expect(page.locator('.world')).toContainText('Position 6')
  await page.getByRole('slider', { name: 'Goal' }).press('End')
  await expect(page.locator('.world')).toContainText('Goal 10')
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('.world')).toContainText('Position 4')
})
test('browse, search by author and topic, recover from empty state, glossary', async ({ page }) => {
  await page.goto('./?lang=tr#research')
  await page.getByRole('link', { name: 'Makaleler', exact: true }).click()
  await expect(page.locator('.paper')).toHaveCount(12)
  await page.getByRole('searchbox').fill('Bardes')
  await page.getByLabel('Konu', { exact: true }).selectOption({ label: 'Planlama' })
  await expect(page.locator('.paper')).toHaveCount(1)
  await page.locator('.paper button').click()
  await expect(page.getByRole('link', { name: 'Makaleyi aç' })).toHaveAttribute(
    'href',
    'https://arxiv.org/abs/2506.09985',
  )
  await page.getByRole('searchbox').fill('xyzxyz')
  await page.getByRole('button', { name: 'Filtreleri temizle' }).click()
  await expect(page.locator('.paper')).toHaveCount(12)
  await page.getByRole('link', { name: 'Öncüler' }).click()
  await expect(page.locator('main')).toContainText('Yann LeCun')
  await page.getByRole('link', { name: 'Sözlük' }).click()
  await page.getByRole('searchbox').fill('collapse')
  await page.locator('summary').first().click()
  await expect(page.locator('details[open]')).toContainText('çökmesi')
})

const routes = ['explore', 'guide', 'image', 'motion', 'action', 'research', 'people', 'papers', 'glossary']
for (const width of [320, 390, 768, 1024, 1536])
  test('responsive routes ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1536 ? 1024 : 844 })
    for (const lang of ['tr', 'en']) {
      await page.goto('./?lang=' + lang)
      for (const route of routes) {
        await page.goto('./?lang=' + lang + '#' + route)
        await expect(page.locator('h1')).toBeVisible()
        const active = ['motion', 'action'].includes(route)
          ? 'image'
          : ['people', 'papers'].includes(route)
            ? 'research'
            : route
        await expect(page.locator('header nav [aria-current]')).toHaveAttribute('href', '#' + active)
        if (['motion', 'action', 'papers', 'people'].includes(route))
          await expect(page.locator('main nav [aria-current]')).toHaveAttribute('href', '#' + route)
        await page.evaluate(async () => {
          await document.fonts.ready
          await Promise.all(Array.from(document.images, (i) => i.decode()))
        })
        await expect(page.locator('vite-error-overlay')).toHaveCount(0)
        const dimensions = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          window.innerWidth,
        ])
        expect.soft(dimensions[0], lang + ' ' + route).toBeLessThanOrEqual(dimensions[1])
        if (
          process.env.EVIDENCE &&
          lang === 'tr' &&
          [390, 1536].includes(width) &&
          ['explore', 'papers', 'image', 'motion'].includes(route)
        ) {
          await page.screenshot({ path: process.env.EVIDENCE + '/' + route + '-' + width + '.png' })
        }
      }
    }
  })
test('automated accessibility checks', async ({ page }) => {
  await page.goto('./?lang=tr')
  for (const route of routes) {
    await page.goto('./?lang=tr#' + route)
    await expect(page.locator('main h1')).toBeVisible()
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        results.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]),
        route,
      )
      .toEqual([])
  }
})
