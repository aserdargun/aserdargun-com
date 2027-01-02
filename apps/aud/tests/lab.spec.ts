import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const overflow = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1)
}
async function accessible(page: Page) {
  const report = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(report.violations.map((x) => [x.id, x.nodes.map((n) => n.target)])).toEqual([])
}
const progressing = async (page: Page, min = 0.12) => {
  await expect
    .poll(() => page.locator('audio').evaluate((el: HTMLAudioElement) => (el.paused ? 0 : el.currentTime)))
    .toBeGreaterThan(min)
  await expect(page.getByRole('alert')).toHaveCount(0)
}
async function language(page: Page, lang: string) {
  await page
    .locator('aserdargun-nav [hreflang=' + lang + ']:visible,.lang-switch button[lang=' + lang + ']:visible')
    .click()
  await expect(page.locator('html')).toHaveAttribute('lang', lang)
  await expect(page).toHaveURL(new RegExp('lang=' + lang))
}

for (const lang of ['tr', 'en'])
  for (const width of [390, 1440]) {
    const tr = lang === 'tr'
    const t = (a: string, b: string) => (tr ? a : b)
    test.describe(lang + ' ' + width, () => {
      test.use({
        viewport: { width, height: width === 390 ? 844 : 1000 },
        isMobile: width === 390,
        hasTouch: width === 390,
      })
      test('speech, STT, delayed agent, A/B, fusion, errors and blind reveal', async ({ page }) => {
        const errors: string[] = []
        page.on('pageerror', (err) => errors.push(err.message))
        page.on('console', (msg) => {
          if (msg.type() === 'error') errors.push(msg.text())
        })
        page.on('response', (r) => {
          if (r.status() >= 400) errors.push(String(r.status()) + r.url())
        })
        const click = (s: string) => page.getByRole('button', { name: s, exact: true }).click()
        const active = (s: string) => page.locator(s + ':visible')
        const tab = (id: string) => page.locator('#tab-' + id).click()
        const play = () => active('.play').click()
        await page.goto('?lang=' + lang)
        await expect(page).toHaveTitle('AUD — ' + t('Ses Zekâsı Laboratuvarı', 'Audio Intelligence Lab'))
        await expect(page.locator('h1')).toHaveText(t('Bir vardiya, iki sinyal.', 'One shift, two signals.'))
        await expect(page.locator('vite-error-overlay')).toHaveCount(0)
        await expect(page.locator('audio')).toHaveJSProperty('paused', true)
        await overflow(page)
        await play()
        await progressing(page)
        await play()
        await expect(page.locator('audio')).toHaveJSProperty('paused', true)
        await active('.scrub').press('End')
        await click(t('Baştan dinle', 'Replay'))
        await progressing(page)
        await click(t('Durdur', 'Stop'))
        await expect(active('.scrub')).toHaveValue('0')
        await click(t('Gürültülü', 'Noisy'))
        await play()
        await progressing(page)
        await click('P-110')
        await expect(page.locator('.transcripts .active')).toContainText(t('Ve yüz bir', 'as the vibration'))
        await click(t('Durdur', 'Stop'))
        for (let i = 0; i < 3; i++) {
          await click(t('Örnek ', 'Case ') + (i + 1))
          await click(t(['Pompa kodu', 'Sayı', 'Birim'][i], ['Pump code', 'Number', 'Unit'][i]))
          await expect(page.locator('.divide > [role=status]')).toContainText(t('Doğru', 'Correct'))
          await click(i === 0 ? '1500 ms' : '200 ms')
          await click(t('Yanıtı dinle', 'Play reply'))
          await progressing(page, i === 0 ? 0.15 : 0.4)
          await click(t('Sözünü kes', 'Interrupt'))
          await expect(page.locator('.reading [role=status]')).toContainText(t('iptal', 'cancelled'))
        }
        await overflow(page)
        if (width === 390) await accessible(page)
        await language(page, t('en', 'tr'))
        await expect(page.locator('.slip')).toContainText('1500 Hz')
        await language(page, lang)
        await tab('pump')
        await expect(active('.trace').first()).toBeVisible()
        await expect(page.locator('.trace:visible')).toHaveCount(3)
        await click(t('Sabit', 'Steady'))
        await click(t('Havalı alet', 'Air tool'))
        await expect(active('.scores').locator('.bad')).toHaveCount(1)
        await click(t('Önce A sonra B', 'A then B'))
        await progressing(page)
        await expect(active('.panel').locator('[aria-pressed=true]')).toContainText('A ·')
        await progressing(page, 3.6)
        await expect(active('.panel').locator('[aria-pressed=true]')).toContainText('B ·')
        await click(t('Durdur', 'Stop'))
        await active('.match input').check()
        await expect(active('.panel').getByRole('status')).toContainText(t('özdeş', 'match'))
        await click(t('Darbeli', 'Pulses'))
        await play()
        await progressing(page)
        await tab('errors')
        await expect(page.locator('audio')).toHaveJSProperty('paused', true)
        const counts = () => page.locator('.metric:visible').allTextContents()
        expect(await counts()).toEqual([15, 2, 0, 6, 5, 3].map((n) => n + ' / 24'))
        await click(t('Tanıdık ses', 'Familiar noise'))
        expect(await counts()).toEqual([0, 7, 0, 6, 0, 4].map((n) => n + ' / 24'))
        await click(t('Yeni ses', 'Unseen noise'))
        await active('.threshold input').press('ArrowRight')
        await expect(active('.threshold input')).toHaveValue('2.1')
        await page.locator('.metric').first().click()
        await expect(active('.scores')).toContainText(t('Yanlış alarm', 'False alarm'))
        await overflow(page)
        if (width === 390) await accessible(page)
        await click(t('Pompada dinle', 'Hear in Pump'))
        await expect(active('.settings')).toContainText(t('Havalı alet', 'Air tool'))
        await tab('blind')
        await expect(active('.panel').locator('canvas')).toHaveCount(1)
        await expect(page.getByRole('button', { name: t('Kanıtları aç', 'Reveal evidence') })).toBeDisabled()
        await click(t('Operatörü dinle', 'Hear operator'))
        await progressing(page)
        await play()
        await progressing(page)
        await click(t('Yalnız ortam', 'Room only'))
        await language(page, t('en', 'tr'))
        await expect(active('.task').locator('[aria-pressed=true]')).toHaveText(
          t('Room only', 'Yalnız ortam'),
        )
        await language(page, lang)
        await click(t('Kanıtları aç', 'Reveal evidence'))
        await expect(active('.panel').locator('canvas')).toHaveCount(3)
        await expect(active('.scores')).toContainText(t('2,1', '2.1'))
        await overflow(page)
        await click(t('Yeni vardiya', 'New shift'))
        await expect(active('.panel').locator('canvas')).toHaveCount(1)
        await page.locator('.notes').click()
        await expect(page.getByRole('dialog')).toContainText('Audio-JEPA')
        const lessons = page.locator('dialog a[href^="/"]')
        expect(await lessons.evaluateAll((list) => list.map((a) => a.getAttribute('href')))).toEqual([
          '/pdt/?lang=' + lang,
          t('/itl/tr/', '/itl/'),
          '/tsf/?lang=' + lang,
          '/jpa/?lang=' + lang,
          '/arl/?lang=' + lang,
          '/lha/?lang=' + lang,
          '/evl/' + lang + '/',
        ])
        await overflow(page)
        await click(t('Kapat', 'Close'))
        expect(errors).toEqual([])
      })
    })
  }
test('failure is localized, text stays available and a retry loads valid PCM', async ({ page }) => {
  await page.route('**/tr-clean.wav', (route) => route.fulfill({ status: 503 }), { times: 1 })
  await page.goto('?lang=tr')
  await expect(page.getByRole('alert')).toContainText('Ses yüklenemedi')
  await page.locator('.more').click()
  await expect(page.locator('#transcript')).toContainText('P-101')
  await page.getByRole('button', { name: 'Tekrar dene' }).click()
  await expect(page.locator('.play')).toBeVisible()
})
