import { test, expect } from '@playwright/test'
import { lessonChecks } from '@aserdargun/lab-ui/checks'
lessonChecks('rsi', 'Recursive Self-Improvement', 'Zelikman', ['sort', 'recursive', 'review'], 0)
test('sort, change the search and undo', async ({ page }) => {
  await page.goto('./?lang=en#sort')
  await expect(page.locator('.missed')).toHaveCount(2)
  await page.getByRole('slider').fill('15')
  await expect(page.locator('.missed')).toHaveCount(0)
  await page.locator('a[href="#recursive"]').first().click()
  const run = page.getByRole('button', { name: 'Run one round' })
  for (let i = 0; i < 4; i++) await run.click()
  await expect(page.locator('.meter').last()).toContainText('18 / 18')
  await expect(page.locator('.meter').first()).toContainText('15 / 18')
  await expect(page.getByText('Budget spent')).toBeDisabled()
  await page.getByText('Undo', { exact: true }).click()
  await expect(page.locator('.meter').last()).toContainText('17 / 18')
  await page.getByRole('slider').fill('11')
  await run.click()
  await expect(page.locator('.meter').first()).toContainText('18 / 18')
})
test('freeze before test, roll back and restart', async ({ page }) => {
  await page.goto('./?lang=en#review')
  const result = page.locator('tbody tr').last().locator('td').last()
  await expect(result).toHaveText('?')
  await page.getByText('Lock and test').click()
  await expect(page.getByRole('slider')).toHaveCount(0)
  await expect(result).toHaveText('7')
  await expect(page.locator('.missed')).toHaveCount(3)
  await page.getByText('Roll back', { exact: true }).click()
  await expect(page.locator('.board')).toContainText('Your choice · 15 mm')
  await page.getByText('Restart', { exact: true }).click()
  await expect(result).toHaveText('?')
})

test('images are loaded from the application directory', async ({ page }) => {
  await page.goto('./?lang=tr')
  const images = page.locator('header img,.picture img')
  await expect(images).toHaveCount(2)
  await expect
    .poll(() =>
      images.evaluateAll((nodes) =>
        nodes.map((node) => {
          const image = node as HTMLImageElement
          return image.naturalWidth ? new URL(image.currentSrc).pathname : ''
        }),
      ),
    )
    .toEqual(['/rsi/mark.svg', '/rsi/lesson.webp'])
})
