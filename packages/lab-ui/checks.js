import { expect, test } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

// The portfolio mounts a shared language bar and hides the standalone select.
export async function switchLanguage(page, language) {
  const bar = page.locator('aserdargun-nav')
  if (await bar.count()) {
    await bar.locator('[hreflang="' + language + '"]').click()
  } else {
    await page.locator('.lang select').selectOption(language)
  }
  await expect(page.locator('html')).toHaveAttribute('lang', language)
}

export function lessonChecks(code, title, source, experiments, firstAnswer) {
  for (const width of [320, 390, 820, 1340]) {
    test('lesson in both languages at ' + width, async ({ page }) => {
      const errors = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.setViewportSize({ width, height: 844 })
      await page.goto('./?lang=tr')
      await expect(page.locator('.picture img')).toBeVisible()
      await expect
        .poll(() => page.locator('.picture img').evaluate((el) => el.naturalWidth))
        .toBeGreaterThan(400)
      const choose = page.locator('.question .choices button')
      await choose.nth(firstAnswer).click()
      await expect(page.locator('.feedback:visible')).toContainText('Doğru')
      await page.getByRole('button', { name: 'Sonraki soru' }).click()
      await page.getByRole('button', { name: 'Yanıtı göster' }).click()
      await expect(page.locator('.photo-label')).toBeVisible()
      await switchLanguage(page, 'en')
      await expect(page).toHaveTitle(new RegExp(title))
      await expect(page.locator('.topic')).toHaveText(title)
      await page.locator('header a[href="#guide"]').click()
      await page.getByRole('button', { name: 'Advanced', exact: true }).click()
      const steps = page.locator('.rail button')
      await expect(steps).toHaveCount(4)
      for (let i = 0; i < 4; i++) {
        await steps.nth(i).click()
        await expect(steps.nth(i)).toHaveAttribute('aria-pressed', 'true')
        await expect(page.locator('.guide-content h2')).toBeVisible()
      }
      await page.locator('.quiz .choices button').nth(1).click()
      await expect(page.locator('.quiz')).toContainText('Correct.')
      for (const section of ['guide', ...experiments, 'research', 'glossary', 'explore']) {
        await page.goto('./?lang=en#' + section)
        await expect(page.locator('a[aria-current="page"][href="#' + section + '"]').last()).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        if (section === 'research') {
          await page.getByRole('searchbox').fill(source)
          await expect(page.locator('.lab-study')).toHaveCount(1)
          await expect(page.locator('.lab-study h2 a')).toHaveAttribute('href', /^https:/)
        }
        if (section === 'glossary') {
          await page.getByRole('searchbox').fill('thiswordisabsent')
          await page.getByRole('button', { name: 'Clear search' }).click()
          expect(await page.locator('dt').count()).toBeGreaterThan(5)
        }
      }
      await expect(page.locator('footer a').last()).toHaveAttribute(
        'href',
        'https://github.com/aserdargun/aserdargun-com/tree/main/apps/' + code,
      )
      expect(errors).toEqual([])
    })
  }
  test('serious accessibility findings', async ({ page }) => {
    for (const hash of ['explore', 'guide', ...experiments, 'research', 'glossary']) {
      await page.goto('./?lang=tr#' + hash)
      await expect(page.locator('a[aria-current="page"][href="#' + hash + '"]').last()).toBeVisible()
      const audit = await new AxeBuilder({ page }).analyze()
      expect
        .soft(
          audit.violations
            .filter((v) => ['serious', 'critical'].includes(v.impact || ''))
            .map((v) => [hash, v.id, v.nodes.slice(0, 2).map((n) => n.target)]),
        )
        .toEqual([])
    }
  })
}
