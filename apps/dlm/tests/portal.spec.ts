import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const base = process.env.LAB_BASE_URL
const catalog = JSON.parse(readFileSync(new URL('../../../data/living-system.json', import.meta.url), 'utf8'))
const aliases = [
  'DLM',
  'difüzyon dil modelleri',
  'diffusion language models',
  'maskeli difüzyon',
  'masked diffusion',
  'remasking',
  'CAPDEC',
]

// Only a composed preview or a published site has the portal and sibling labs.
// Both public homepages use canonical aserdargun.com anchors, including the mirror.
if (base)
  for (const lang of ['tr', 'en'])
    for (const mobile of [false, true]) {
      const prefix = lang === 'tr' ? '/tr/' : '/'
      const path = '/dlm/?lang=' + lang
      const target = new URL(path, new URL(base).protocol === 'https:' ? 'https://aserdargun.com' : base)
      test.describe('portal ' + lang + ' ' + (mobile ? 'mobile' : 'desktop'), () => {
        test.use({
          viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
          isMobile: mobile,
          hasTouch: mobile,
          locale: lang === 'tr' ? 'tr-TR' : 'en-US',
        })
        test('open and return from both learning views, search in both directories', async ({ page, context }) => {
          test.setTimeout(80000)
          const errors: string[] = []
          context.on('weberror', (e) => errors.push(e.error().message))
          await page.goto(prefix + '#learning')
          for (const view of ['learning', 'flow']) {
            if (view === 'flow') await page.locator('input[value=flow]').check()
            const link = page.locator('[data-' + view + '-app=dlm]')
            await expect(link).toBeVisible()
            await expect(link).toHaveAttribute('data-learning-parent', 'llm')
            await expect(page.locator('[data-' + view + '-app]')).toHaveCount(catalog.applications.length)
            const open = context.waitForEvent('page')
            if (mobile) await link.tap()
            else await link.press('Enter')
            const lab = await open
            await expect(lab).toHaveURL(target.href)
            await expect(lab.locator('html')).toHaveAttribute('lang', lang)
            const nav = lab.locator('aserdargun-nav')
            await expect(nav.locator('.identity img')).toHaveAttribute('src', '/icons/apps/dlm.svg')
            await lab.locator('#next').click()
            await expect(lab.locator('.diffusion')).toHaveAttribute('data-status', 'mixed')
            if (view === 'learning') {
              await nav.locator('button').click()
              await expect(nav.locator('.list a')).toHaveCount(catalog.applications.length)
              for (const term of aliases) {
                await nav.getByRole('searchbox').fill(term)
                await expect(nav.locator('.list a[href="' + path + '"]')).toBeVisible()
              }
              await nav.getByRole('searchbox').press('Escape')
              await nav.locator('.home').click()
            } else {
              await lab.locator('footer a[href$="#learning"]').click()
            }
            await expect(lab).toHaveURL((url) => url.pathname === prefix)
            await expect(lab.locator('[data-learning-app=dlm]')).toBeAttached()
            await lab.close()
          }
          await page.goto(prefix + 'applications/')
          const search = page.locator('[data-app-search]')
          for (const term of aliases) {
            await search.fill(term)
            await expect(page.locator('[data-app-code=dlm] a[href*="' + path + '"]')).toBeVisible()
            if (term === 'DLM') await expect(page.locator('[data-app-row]:visible')).toHaveCount(1)
          }
          expect(errors).toEqual([])
        })
        test('sibling lessons link back to DLM in the active language', async ({ page, context }) => {
          test.setTimeout(60000)
          for (const code of ['llm', 'tfl']) {
            await page.goto('?lang=' + lang)
            await page.locator('footer a[href^="/' + code + '/"]').click()
            await expect(page.locator('html')).toHaveAttribute('lang', lang)
            if (code === 'tfl') await page.locator('.context-panel summary').first().click()
            const back = page.locator('main a[href="' + path + '"]').first()
            const open = context.waitForEvent('page')
            await back.click()
            const lab = await open
            await expect(lab.locator('html')).toHaveAttribute('lang', lang)
            await expect(lab.locator('.diffusion')).toBeVisible()
            await lab.close()
          }
        })
      })
    }
