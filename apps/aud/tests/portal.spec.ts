import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const base = process.env.LAB_BASE_URL
const count = JSON.parse(readFileSync(new URL('../../../data/living-system.json', import.meta.url), 'utf8'))
  .applications.length
// Published mirrors preserve the canonical anchors. The local preview rebases them.
const targetBase = base && new URL(base).protocol === 'https:' ? 'https://aserdargun.com/' : base
const aliases = [
  'AUD',
  'audio intelligence',
  'ses zekası',
  'STT',
  'TTS',
  'machine sound',
  'makine sesi',
  'titreşim',
  'voice agent',
]

// The standalone preview contains only AUD. Use the same suite for the
// composed portal and the public domain once the deployment has completed.
if (base && process.env.LAB_PORTAL)
  for (const lang of ['tr', 'en'])
    for (const mobile of [false, true]) {
      const prefix = lang === 'tr' ? '/tr/' : '/'
      test.describe('portal ' + lang + ' ' + (mobile ? 'mobile' : 'desktop'), () => {
        test.use({
          viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
          isMobile: mobile,
          hasTouch: mobile,
          locale: lang === 'tr' ? 'tr-TR' : 'en-US',
        })
        test('activate both learning views and search the catalog and shared navigation', async ({
          page,
          context,
        }) => {
          const errors: string[] = []
          page.on('pageerror', (e) => errors.push(e.message))
          await page.goto(prefix + '#learning')
          const target = '/aud/?lang=' + lang
          for (const view of ['learning', 'flow']) {
            if (view === 'flow') await page.locator('input[value="flow"]').check()
            const a = page.locator('[data-' + view + '-app="aud"]')
            await expect(a).toBeVisible()
            await expect(a).toHaveAttribute('data-learning-parent', 'itl')
            await expect(page.locator('[data-' + view + '-app]')).toHaveCount(count)
            expect(new URL((await a.getAttribute('href')) ?? '', page.url()).href).toBe(
              new URL(target, targetBase).href,
            )
            const popup = context.waitForEvent('page')
            if (mobile) await a.tap()
            else await a.press('Enter')
            const lab = await popup
            lab.on('pageerror', (e) => errors.push(e.message))
            await expect(lab).toHaveURL(new URL(target, targetBase).href)
            await expect(lab.locator('html')).toHaveAttribute('lang', lang)
            await expect(lab.locator('.plot canvas')).toBeVisible()
            const nav = lab.locator('aserdargun-nav')
            await expect(nav.locator('.identity img')).toHaveAttribute('src', '/icons/apps/aud.svg')
            await expect(nav.locator('.home')).toHaveAttribute('href', prefix)
            if (view === 'flow') {
              await nav.locator('button').click()
              await expect(nav.locator('.list a')).toHaveCount(count)
              for (const text of aliases) {
                await nav.getByRole('searchbox').fill(text)
                await expect(nav.locator('.list a[href="' + target + '"]')).toBeVisible()
                if (text === 'AUD') await expect(nav.locator('.list a:visible')).toHaveCount(1)
              }
            }
            if (view === 'flow') await nav.getByRole('searchbox').press('Escape')
            await lab.locator('.play').click()
            await expect
              .poll(() => lab.locator('audio').evaluate((el: HTMLAudioElement) => el.currentTime))
              .toBeGreaterThan(0.1)
            await nav.locator('.home').click()
            await expect(lab).toHaveURL(new URL(prefix, targetBase).href)
            await expect(lab.locator('[data-learning-app=aud]')).toHaveCount(1)
            await lab.close()
          }
          await page.goto(prefix + 'applications/')
          await expect(page.locator('[data-app-row]')).toHaveCount(count)
          const box = page.locator('[data-app-search]')
          for (const text of aliases) {
            await box.fill(text)
            const row = page.locator('[data-app-code=aud]')
            await expect(row).toBeVisible()
            await expect(row.locator('a[href*="/aud/?lang=' + lang + '"]')).toBeVisible()
            if (text === 'AUD') {
              await expect(page.locator('[data-app-row]:visible')).toHaveCount(1)
              await expect(page.locator('[data-app-code=sec]')).toBeHidden()
            }
          }
          await box.fill('AUD')
          const catalogLink = page.locator('[data-app-code=aud] a[href*="/aud/?lang=' + lang + '"]')
          const opened = context.waitForEvent('page')
          await catalogLink.first().click()
          const app = await opened
          await expect(app.locator('.play')).toBeVisible()
          await expect(app.locator('html')).toHaveAttribute('lang', lang)
          await app.close()
          await box.fill('SEC')
          await expect(page.locator('[data-app-code=sec]')).toBeVisible()
          expect(errors).toEqual([])
        })
      })
    }
