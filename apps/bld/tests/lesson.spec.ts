import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { lessonChecks } from '@aserdargun/lab-ui/checks'
import { filename, ownership, service, transfer } from '../src/model'

const experiments = ['minutes', 'ownership', 'effects', 'tests']
lessonChecks('bld', 'Blood Programming Language', 'Ownership and Memory', experiments, 1)

test('check the limit, keep the selection when changing language and download the exact failing program', async ({
  page,
}) => {
  await page.goto('./?lang=tr#minutes')
  await page.getByRole('button', { name: 'Sınırı dene' }).click()
  await expect(page.locator('.ticket')).toContainText('09:30')
  await expect(page.locator('.ticket')).toHaveAttribute('data-open', 'false')
  await page.getByRole('button', { name: '<= 30' }).click()
  await expect(page.locator('.explanation')).toContainText('Test başarısız')
  await page.locator('.lang select').selectOption('en')
  await expect(page.locator('.ticket')).toHaveAttribute('data-open', 'true')
  await expect(page.locator('.explanation')).toContainText('Test failed')
  const pending = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download' }).click()
  const download = await pending
  expect(download.suggestedFilename()).toBe(filename)
  expect(await readFile(await download.path(), 'utf8')).toBe(transfer([30], '<=').source)
  await page.getByRole('button', { name: 'Reset' }).click()
  await expect(page.locator('.ticket')).toContainText('09:29')
  await expect(page.locator('.explanation')).toContainText('Test passed')
  await page.locator('summary').click()
  await expect(page.locator('details')).toContainText('blood test ' + filename)
})

test('ownership and the two missing service declarations stay distinguishable', async ({ page }) => {
  await page.goto('./?lang=en#ownership')
  await page.getByRole('button', { name: 'Move', exact: true }).click()
  const verdict = page.locator('.explanation')
  const source = page.locator('.source pre')
  await expect(verdict).toContainText('use_after_move')
  await expect(source).toHaveText(ownership('move').source)
  await page.getByRole('button', { name: 'Clone' }).click()
  await expect(verdict).toContainText('Test passed')
  await expect(source).toHaveText(ownership('clone').source)
  await page.getByRole('button', { name: 'Mutate' }).click()
  await expect(page.locator('.trace')).toContainText('"used"')
  await page.locator('a[href="#effects"]').click()
  await page.getByRole('button', { name: '09:30' }).click()
  for (const part of ['needs', 'provide'] as const) {
    await page.getByRole('button', { name: 'No ' + part }).click()
    await expect(verdict).toContainText('service_wiring')
    await expect(source).toHaveText(service(30, part).source)
  }
  await page.getByRole('button', { name: 'Both' }).click()
  await expect(verdict).toContainText('Test passed')
  await expect(source).toHaveText(service(30, 'connected').source)
})

test('catch and repair the off-by-one error with the single decisive test', async ({ page }) => {
  await page.goto('./?lang=tr#tests')
  const verdict = page.locator('.explanation')
  await expect(verdict).toHaveAttribute('data-verdict', 'passed')
  const input = (n: string) => page.getByRole('checkbox', { name: n })
  await input('30').check()
  await expect(verdict).toHaveAttribute('data-verdict', 'failed')
  await input('29').uncheck()
  await input('31').uncheck()
  await expect(input('30')).toBeDisabled()
  await page.getByRole('button', { name: '< 30', exact: true }).click()
  await expect(verdict).toHaveAttribute('data-verdict', 'passed')
  await expect(page.locator('.source pre')).toHaveText(transfer([30], '<').source)
})

test('copy the current program, then change the clock and check the updated source', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('./?lang=en#effects')
  for (const minute of [29, 30] as const) {
    await page.getByRole('button', { name: '09:' + minute }).click()
    await page.getByRole('button', { name: 'Copy', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
      service(minute, 'connected').source,
    )
  }
})

test('all sources and glossary results are searchable in Turkish', async ({ page }) => {
  await page.goto('./?lang=tr#research')
  await expect(page.locator('.lab-study a')).toHaveCount(6)
  await page.getByRole('searchbox').fill('katman')
  await expect(page.locator('.lab-study a')).toHaveText('Effects, Errors and Diagnostics')
  await page.locator('header a[href="#glossary"]').click()
  await expect(page.getByRole('searchbox')).toHaveAttribute('placeholder', 'Terim veya tanım ara')
  await page.getByRole('searchbox').fill('ÖDÜNÇ')
  await expect(page.locator('dt')).toContainText('Ödünç alma')
})
