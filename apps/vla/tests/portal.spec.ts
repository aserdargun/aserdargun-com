import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'

const base = process.env.LAB_BASE_URL
const count = JSON.parse(readFileSync(new URL('../../../data/living-system.json', import.meta.url), 'utf8'))
  .applications.length
// Published mirrors preserve the canonical anchors. The local preview rebases them.
const targetBase = base && new URL(base).protocol === 'https:' ? 'https://aserdargun.com/' : base
const aliases = ['VLA', 'vision language action', 'görme dil eylem', 'manometre', 'sanal robot']

// The standalone preview contains only VLA. Use the same suite for the
// composed portal and the public domain once the deployment has completed.
if (base)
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
          const target = '/vla/?lang=' + lang
          for (const view of ['learning', 'flow']) {
            if (view === 'flow') await page.locator('input[value="flow"]').check()
            const a = page.locator('[data-' + view + '-app="vla"]')
            await expect(a).toBeVisible()
            await expect(a).toHaveAttribute('data-learning-parent', 'eng')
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
            await expect(lab.locator('.viewer .camera')).toBeVisible()
            const nav = lab.locator('aserdargun-nav')
            await expect(nav.locator('.identity img')).toHaveAttribute('src', '/icons/apps/vla.svg')
            await expect(nav.locator('.home')).toHaveAttribute('href', prefix)
            if (view === 'flow') {
              await nav.locator('button').click()
              await expect(nav.locator('.list a')).toHaveCount(count)
              for (const text of aliases) {
                await nav.getByRole('searchbox').fill(text)
                await expect(nav.locator('.list a[href="' + target + '"]')).toBeVisible()
                if (text === 'VLA') await expect(nav.locator('.list a:visible')).toHaveCount(1)
              }
            }
            await lab.close()
          }
          await page.goto(prefix + 'applications/')
          await expect(page.locator('[data-app-row]')).toHaveCount(count)
          const box = page.locator('[data-app-search]')
          for (const text of aliases) {
            await box.fill(text)
            const row = page.locator('[data-app-code=vla]')
            await expect(row).toBeVisible()
            await expect(row.locator('a[href*="/vla/?lang=' + lang + '"]')).toBeVisible()
            if (text === 'VLA') {
              await expect(page.locator('[data-app-row]:visible')).toHaveCount(1)
              await expect(page.locator('[data-app-code=evl]')).toBeHidden()
            }
          }
          await box.fill('EVL')
          await expect(page.locator('[data-app-code=evl]')).toBeVisible()
          expect(errors).toEqual([])
        })
      })
    }
