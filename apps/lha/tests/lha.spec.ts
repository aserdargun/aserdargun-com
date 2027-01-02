import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { switchLanguage } from '@aserdargun/lab-ui/checks'
import { policies, steps, storageKey } from '../src/engine'

const submit = (page: Page) => page.locator('button[type=submit]').click()
const radio = (page: Page, choice: string) => page.locator('input[value="' + choice + '"]')
async function widthCheck(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
    )
    .toBeLessThanOrEqual(1)
  expect(
    await page.locator('main').evaluate((main) =>
      Array.from(main.querySelectorAll('button,td,th,.option,.meta,.shifts,.task,.instrument,.transport'))
        .filter((node) => node.scrollWidth > node.clientWidth + 2)
        .map((node) => node.className || node.tagName),
    ),
  ).toEqual([])
}
async function audit(page: Page) {
  const report = await new AxeBuilder({ page }).include('main').analyze()
  expect(report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
}
for (const lang of ['tr', 'en'] as const) {
  const other = lang === 'tr' ? 'en' : 'tr'
  for (const width of [390, 1440]) {
    test.describe(lang + ' ' + width, () => {
      test.use({
        viewport: { width, height: width === 390 ? 844 : 1000 },
        isMobile: width === 390,
        hasTouch: width === 390,
      })
      test('complete all three shifts, interrupt, restore, compare and replay both approaches', async ({
        page,
      }) => {
        const errors: string[] = []
        page.on('pageerror', (e) => errors.push(e.message))
        page.on('console', (e) => {
          if (e.type() === 'error' || e.type() === 'warning') errors.push(e.text())
        })
        page.on('response', (r) => {
          if (r.status() >= 400) errors.push(r.url())
        })
        await page.goto('./?lang=' + lang)
        await expect(page).toHaveTitle(lang === 'tr' ? /Uzun Süreli Ajan/ : /Long-Horizon Agents/)
        await expect(page.locator('html')).toHaveAttribute('lang', lang)
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
          lang === 'tr'
            ? 'Dün doğru olan bilgi, bugün hâlâ kullanılabilir mi?'
            : 'Can we still rely on what was true yesterday?',
        )
        await expect(page.locator('vite-error-overlay')).toHaveCount(0)
        await expect(page.locator('.trace')).toBeVisible()
        await expect(page.locator('.meta')).toContainText('VS-17')
        await expect(page.locator('.meta')).toContainText('C04')
        await page.evaluate(() => document.fonts.ready)
        for (const [i, step] of steps.entries()) {
          await expect(page.locator('[data-step]')).toHaveAttribute('data-step', step.id)
          await widthCheck(page)
          if (i === 1) {
            await expect(page.locator('.ledger')).toContainText('VS-24 / C09')
            await radio(page, 'status').check()
            await page.locator('.pause').click()
            await expect(page.locator('[data-step="paused"]')).toBeVisible()
            await switchLanguage(page, other)
            await expect(page).toHaveURL(new RegExp('lang=' + other))
            await page.reload()
            await expect(page.locator('[data-step="paused"]')).toBeVisible()
            await page.locator('.task .primary').click()
            await expect(radio(page, 'status')).toBeChecked()
            await switchLanguage(page, lang)
            await expect(radio(page, 'status')).toBeChecked()
          }
          if (i === 2) {
            await expect(page.locator('[data-event=revision]')).toContainText('P-8 v3')
            await expect(page.locator('[data-event=interruption]')).toBeVisible()
          }
          if (i === 3) {
            await expect(page.locator('.ledger')).toContainText('M17')
            await expect(page.locator('.ledger')).toContainText('M24')
            await expect(page.locator('[data-event=recover]')).toBeVisible()
          }
          await radio(page, policies.check[i]).check()
          await submit(page)
        }
        await expect(page.locator('[data-step=results]')).toBeVisible()
        await expect(page.locator('[data-result=stale] td')).toHaveText(['0', '2', '0'])
        await expect(page.locator('[data-result=human] td')).toHaveText(['1', '0', '1'])
        await expect(page.locator('[data-result=resumed] td')).toHaveText(['1', '0', '1'])
        await widthCheck(page)
        await page.locator('.pick select').selectOption('1')
        await expect(page.locator('[data-event=register]')).toHaveCount(2)
        await page.locator('.transport button').nth(2).click()
        await expect(page.getByRole('slider')).toHaveValue('1')
        await switchLanguage(page, other)
        await expect(page.getByRole('slider')).toHaveValue('1')
        await expect(page.locator('.pick select')).toHaveValue('1')
        await expect(page.locator('.replay p')).toContainText(other === 'tr' ? 'dengesizlik' : 'imbalance')
        await page.locator('.transport button').nth(1).click()
        await expect(page.getByRole('slider')).toHaveValue('2', { timeout: 7000 })
        await page.locator('.transport button').nth(1).click()
        await page.locator('.pick select').selectOption('2')
        await expect(page.locator('[data-event=register]')).toHaveCount(1)
        await expect(page.getByRole('slider')).toHaveValue('0')
        await switchLanguage(page, lang)
        await page.locator('.comparison .primary').click()
        for (const id of policies.reuse) {
          await radio(page, id).check()
          await submit(page)
        }
        await expect(page.locator('[data-result=stale] td')).toHaveText(['2', '2', '0'])
        await expect(page.locator('[data-result=lost] td')).toHaveText(['1', '1', '0'])
        await expect(page.locator('[data-result=duplicates] td')).toHaveText(['1', '1', '0'])
        await expect(page.locator('[data-result=unsupported] td')).toHaveText(['1', '1', '0'])
        await widthCheck(page)
        for (const code of ['hns', 'arl', 'mem', 'dpl', 'evl'])
          await expect(page.locator('footer a[href^="/' + code + '/"]')).toHaveAttribute(
            'href',
            '/' + code + '/' + (['hns', 'evl'].includes(code) ? lang + '/' : '?lang=' + lang),
          )
        expect(errors).toEqual([])
      })
    })
  }
  test(
    'keyboard, recovery and accessibility throughout the experiment · ' + lang,
    async ({ page, browserName }) => {
      await page.addInitScript((key) => localStorage.setItem(key, '{broken'), storageKey)
      await page.setViewportSize({ width: 320, height: 830 })
      await page.goto('./?lang=' + lang)
      await expect(page.getByRole('status')).toBeVisible()
      await radio(page, 'record').focus()
      await page.keyboard.press('ArrowDown')
      await expect(radio(page, 'brief')).toBeChecked()
      // WebKit on macOS uses Option+Tab to include buttons in keyboard navigation.
      const allControls = browserName === 'webkit' && process.platform === 'darwin'
      await page.keyboard.press(allControls ? 'Alt+Tab' : 'Tab')
      await expect(page.locator('button[type=submit]')).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.locator('.stage')).toBeFocused()
      await page.locator('.back').click()
      await expect(radio(page, 'brief')).toBeChecked()
      for (const [i, step] of steps.entries()) {
        await widthCheck(page)
        await audit(page)
        await radio(page, step.id === 'decision' ? 'measure' : policies.check[i]).check()
        await submit(page)
      }
      await expect(page.locator('[data-result=additional] td')).toHaveText(['1', '0', '0'])
      await page.locator('footer summary').click()
      await widthCheck(page)
      await audit(page)
    },
  )
}

test('blocked storage preserves the live session, including a fallback restart and a changed decision', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('storage disabled')
      },
    }),
  )
  await page.goto('./?lang=en')
  await expect(page.getByRole('status')).toContainText('Storage unavailable')
  await submit(page)
  await radio(page, 'status').check()
  await submit(page)
  await submit(page)
  await expect(page.locator('[data-event=fallback]')).toBeVisible()
  await expect(page.locator('[data-event=register]')).toHaveCount(2)
  await switchLanguage(page, 'tr')
  await expect(page.getByRole('status')).toContainText('Depolama kapalı')
  await page.locator('.back').click()
  await radio(page, 'skip').check()
  await submit(page)
  await expect(page.locator('[data-event=register]')).toHaveCount(1)
  await expect(page.locator('[data-event=lost]')).toBeVisible()
  await expect(page.locator('[data-event=fallback]')).toHaveCount(0)
})
