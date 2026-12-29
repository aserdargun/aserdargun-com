import { test, expect } from '@playwright/test'
import { lessonChecks } from '@aserdargun/lab-ui/checks'
lessonChecks(
  'prh',
  'Platonic Representation Theorem',
  'Balestriero',
  ['alignment', 'neighbours', 'controls'],
  1,
)
test('fit only the anchors then break a hypothesis', async ({ page }) => {
  await page.goto('./?lang=en#alignment')
  const solve = page.getByRole('button', { name: 'Fit using 1 and 2' })
  const error = page.locator('.stats b').nth(1)
  const graph = page.locator('.overlay svg')
  await expect(graph).toBeVisible()
  expect((await graph.boundingBox())?.height).toBeGreaterThan(190)
  await expect(error).not.toHaveText('0')
  await solve.click()
  await expect(error).toHaveText('0')
  await page.getByRole('checkbox').check()
  await solve.click()
  await expect(error).toHaveText('0')
  await expect(page.locator('.reason')).toContainText('Reflection')
  await page.getByText('Other ring', { exact: true }).click()
  await expect(error).not.toHaveText('0')
  await page.getByText('Self only', { exact: true }).click()
  await expect(page.locator('.stats b').last()).toHaveText('0')
  await page.locator('summary').click()
  await expect(page.locator('tbody tr')).toHaveCount(8)
})
test('shuffled control saturates for a full neighbourhood', async ({ page }) => {
  await page.goto('./?lang=en#neighbours')
  await page.getByRole('slider').first().fill('85')
  await expect(page.locator('.stats b').nth(1)).toHaveText('100%')
  await page.locator('a[href="#controls"]').click()
  await page.getByRole('slider', { name: 'Neighbours (k)' }).press('End')
  await expect(page.locator('.stats b').nth(2)).toHaveText('100%')
  await expect(page.locator('.reason')).toContainText('list is full')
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
    .toEqual(['/prh/mark.svg', '/prh/lesson.webp'])
})
