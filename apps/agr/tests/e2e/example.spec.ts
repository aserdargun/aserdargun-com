import { expect, test } from '@playwright/test'

for (const lang of ['tr', 'en']) {
  test('scripted debate stays local in ' + lang, async ({page}) => {
    const network: string[] = []
    page.on('request', request => {
      const target = new URL(request.url())
      if (target.hostname.endsWith('openrouter.ai') || target.pathname.startsWith('/api/') ||
          ['fetch','xhr'].includes(request.resourceType())) network.push(request.url())
    })
    await page.addInitScript(() => localStorage.setItem('private-fixture', 'unchanged'))
    await page.goto('/?example=1&lang=' + lang)
    const lesson = page.getByTestId('example')
    await expect(lesson).toContainText(lang === 'tr' ? 'Kurgusal ders' : 'Scripted lesson')
    await lesson.getByRole('button').first().click()
    await page.getByTestId('reply-majority').click()
    await expect(page.getByTestId('lesson-result').locator('b').last()).toHaveText('2/3')
    await page.getByTestId('reply-evidence').click()
    await expect(page.getByTestId('lesson-result').locator('b').last()).toHaveText('3/3')
    await page.locator('.ag-locale button[aria-pressed=false]').click()
    await expect(page.getByTestId('lesson-result').locator('b').last()).toHaveText('3/3')
    await lesson.getByRole('button').last().click()
    await expect(page.getByTestId('lesson-result')).toHaveCount(0)
    expect(await page.evaluate(() => Object.fromEntries(Object.entries(localStorage)))).toEqual({'private-fixture':'unchanged'})
    expect(network).toEqual([])
  })
}
