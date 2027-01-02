import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { switchLanguage } from '@aserdargun/lab-ui/checks'

async function checkWidth(page: Page) {
  await page.evaluate(() => document.fonts.ready)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(1)
  expect(
    await page.locator('main').evaluate((root) =>
      Array.from(root.querySelectorAll('button,td,summary,h1,h2'))
        .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
        .map((el) => el.textContent),
    ),
  ).toEqual([])
}

for (const lang of ['tr', 'en'] as const)
  for (const width of [390, 1440]) {
    const tr = lang === 'tr'
    test.describe(lang + ' / ' + width, () => {
      test.use({
        viewport: { width, height: width === 390 ? 844 : 960 },
        isMobile: width === 390,
        hasTouch: width === 390,
        locale: tr ? 'tr-TR' : 'en-US',
      })
      test('masked front → new view → mark → zoom → language switch → read → verify → replay', async ({
        page,
      }) => {
        const errors: string[] = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (m) => {
          if (['error', 'warning'].includes(m.type())) errors.push(m.text())
        })
        page.on('response', (r) => {
          if (r.status() >= 400) errors.push(r.url())
        })
        await page.goto('./?lang=' + lang)
        await expect(page).toHaveTitle(tr ? /Görme, Dil ve Eylem/ : /Vision-Language-Action/)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          tr ? 'P-101 denetimi' : 'P-101 inspection',
        )
        await expect(page.locator('vite-error-overlay')).toHaveCount(0)
        const view = page.locator('.viewer .camera')
        const action = page.locator('.primary')
        await expect
          .poll(() => view.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth))
          .toBe(2000)
        await checkWidth(page)
        await expect(action).toHaveText(tr ? 'B’yi işaretle' : 'Mark gauge B')
        await page.locator('.choices button').first().click()
        await expect(action).toHaveText(tr ? 'A’yı işaretle' : 'Mark gauge A')
        await page.locator('.choices button').nth(1).click()
        await page.getByRole('switch').click()
        await expect(view.getByRole('img')).toHaveAccessibleName(/A · —.*B · —/)
        await expect(view.locator('svg')).not.toContainText(/ÇIKIŞ|EMİŞ|SUCTION|DISCHARGE/)
        await expect(view.locator('.reticle')).toHaveCount(0)
        await expect(action).toHaveText(tr ? 'Yan açıya geç' : 'Move to side view')
        await action.click()
        await expect(view).toHaveAttribute('data-camera', 'side')
        await expect(view.locator('img')).toHaveAttribute('src', /side.webp/)
        await expect(view.getByRole('img')).toHaveAccessibleName(tr ? /B · Çıkış/ : /B · Discharge/)
        await action.click()
        await expect(view.locator('.hit').last()).toHaveAttribute('aria-pressed', 'true')
        await action.click()
        await expect(view).toHaveAttribute('data-focus', 'B')
        await switchLanguage(page, tr ? 'en' : 'tr')
        await expect(view).toHaveAttribute('data-focus', 'B')
        await expect(view).toHaveAttribute('data-camera', 'side')
        await expect(page).toHaveURL(new RegExp(tr ? 'lang=en' : 'lang=tr'))
        await action.click()
        await expect(page.locator('.console [role=status]')).toContainText(tr ? '2.8 bar' : '2,8 bar')
        await page.locator('.secondary button').first().click()
        await switchLanguage(page, lang)
        await expect(action).toHaveText(tr ? 'İbreyi oku' : 'Read dial')
        await action.click()
        await action.click()
        await expect(page.locator('[data-run=you] td')).toHaveText(
          tr ? ['B · doğru', '2,8 bar · doğru', '1', '1'] : ['B · correct', '2.8 bar · correct', '1', '1'],
        )
        await expect(page.locator('[data-run=immediate] td')).toHaveText(
          tr
            ? ['A · yanlış (tahmin)', '1,2 bar · doğru', '0', '1']
            : ['A · wrong (guess)', '1.2 bar · correct', '0', '1'],
        )
        await page.locator('.play').click()
        await expect(page.locator('.replay .camera[data-camera=front]')).toHaveCount(2)
        await expect(page.locator('.replay .camera[data-camera=side]')).toHaveCount(1)
        await page.locator('.play').click()
        await page.locator('.transport button').first().click()
        await expect(page.locator('.replay .camera[data-camera=front]')).toHaveCount(2)
        await page.locator('.transport button').nth(1).click()
        await expect(page.locator('.replay .camera[data-camera=side]')).toHaveCount(1)
        await page.locator('.records summary').click()
        await expect(page.locator('.trace').first().locator('li')).toHaveCount(6)
        await checkWidth(page)
        await action.click()
        await expect(view).toHaveAttribute('data-camera', 'front')
        await expect(page.getByRole('switch')).toBeChecked()
        await page.locator('.swap').click()
        await action.click()
        await expect(action).toHaveText(tr ? 'A’yı işaretle' : 'Mark gauge A')
        expect(errors).toEqual([])
      })
    })
  }

test('keyboard only, ambiguous instruction, new answer, no evidence, abstention, undo and retry', async ({
  page,
  browserName,
}) => {
  await page.goto('./?lang=en')
  // WebKit on macOS includes buttons and links in traversal with Option+Tab.
  const nextControl = browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const tabTo = async (selector: string) => {
    const control = page.locator(selector)
    for (let i = 0; i < 35; i++) {
      if (await control.evaluate((el) => el.matches(':focus-visible'))) return
      await page.keyboard.press(nextControl)
    }
    throw new Error('No keyboard access to ' + selector)
  }
  const enter = () => page.keyboard.press('Enter')
  await tabTo('.help')
  await enter()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await tabTo('[role=switch]')
  await page.keyboard.press('Space')
  await tabTo('.mask input')
  await page.keyboard.press('Space')
  await tabTo('.choices button:last-child')
  await enter()
  await tabTo('.primary')
  await enter()
  await expect(page.locator('.choices button').first()).toBeFocused()
  await expect(page.locator('.console [role=status]')).toContainText('Which line')
  await enter()
  await tabTo('.primary')
  await enter()
  await expect(page.locator('.primary')).toHaveText('Stop without choosing')
  await enter()
  await expect(page.locator('[data-run=you] td')).toHaveText(['No selection', '—', '1', '0'])
  await tabTo('.secondary button:first-child')
  await enter()
  await expect(page.locator('.primary')).toHaveText('Stop without choosing')
})

test('manual wrong gauge, unnecessary stop, and manual wrong pressure', async ({ page }) => {
  await page.goto('./?lang=tr')
  const action = page.locator('.primary')
  await page.locator('.secondary button').last().click()
  await expect(page.locator('.console [role=status]')).toContainText('Gereksiz duruş')
  await action.click()
  await page.locator('.hit').first().click()
  await expect(page.locator('.console [role=status]')).toContainText('uyuşmuyor')
  await page.locator('.hit').last().click()
  await action.click()
  await page.locator('.manual summary').click()
  await page.locator('input[name=bar]').fill('0,8')
  await page.locator('.manual button').click()
  await action.click()
  await expect(page.locator('[data-run=you] td')).toHaveText(['B · doğru', '0,8 bar · yanlış', '0', '1'])
  await expect(page.locator('.console [role=status]')).toContainText('2,8 bar')
})

test('small screens, tablet, desktop and accessible interactive states', async ({ page }) => {
  await page.goto('./?lang=en')
  for (const width of [320, 360, 680, 768, 940, 951, 1024, 1230, 1440]) {
    await page.setViewportSize({ width, height: 820 })
    await checkWidth(page)
  }
  for (const selector of ['.help', '.play']) {
    await page.locator(selector).click()
    const report = await new AxeBuilder({ page }).include('main').analyze()
    expect(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
    await page.keyboard.press('Escape')
  }
})
