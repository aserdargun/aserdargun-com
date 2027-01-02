import { test, expect } from '@playwright/test'
import { lessonChecks } from '@aserdargun/lab-ui/checks'

lessonChecks('dgm', 'Darwin Gödel Machine', 'Schmidhuber', ['maze', 'archive', 'selection'], 1)

test('replay the fifth maze, inspect a return and change the language without losing the current move', async ({
  page,
}) => {
  await page.goto('./?lang=tr#maze')
  const result = page.locator('.board [role=status]')
  await expect(result).toHaveText('Çıkmazda kaldı')
  await page.getByRole('button', { name: 'E İz ve geri dönüş' }).click()
  await expect(result).toHaveText('Bayrağa ulaştı')
  await expect(page.locator('.board .readout span')).toHaveText('Adım 18 / 28')
  await page.getByRole('button', { name: 'Rotayı oynat' }).click()
  await expect(page.getByRole('slider')).not.toHaveValue('18')
  await page.getByRole('button', { name: 'Durdur' }).click()
  await page.getByRole('slider').fill('6')
  await expect(result).toHaveText('Geri dönüyor')
  await page.locator('.lang select').selectOption('en')
  await expect(result).toHaveText('Backtracking')
  await expect(page.getByRole('slider')).toHaveValue('6')
  await page.getByRole('button', { name: 'Next step' }).click()
  await expect(page.getByRole('slider')).toHaveValue('7')
  await page.getByRole('button', { name: 'Maze 3 · unsolved' }).click()
  await expect(result).toHaveText('Out of moves')
  await page.getByRole('button', { name: 'F All three tools' }).click()
  await expect(result).toHaveText('Flag reached')
})
test('test an ineligible agent, admit two branches and return from the maze', async ({ page }) => {
  await page.goto('./?lang=en#archive')
  const buttons = page.locator('.tree button')
  const patch = (name: string) => page.getByRole('button', { name: new RegExp(name) }).click()
  await expect(buttons).toHaveCount(3)
  await page.getByRole('checkbox').uncheck()
  await patch('Add backtracking')
  await expect(page.locator('.result')).toContainText('Rejected')
  await expect(buttons).toHaveCount(3)
  await page.getByRole('checkbox').check()
  await patch('Add backtracking')
  await expect(buttons).toHaveCount(4)
  await expect(page.locator('.result')).toContainText('Newly solved · 4, 5, 6')
  await patch('Add compass')
  await expect(buttons).toHaveCount(5)
  await expect(page.locator('.result')).toContainText('5/6 → 6/6')
  await expect(buttons.filter({ hasText: 'All three tools' })).toContainText('0%')
  await buttons.nth(1).click()
  await patch('Add trail')
  await expect(buttons).toHaveCount(6)
  await page.locator('.route-link').click()
  await expect(page.locator('.versions [aria-pressed=true]')).toContainText('Compass and trail')
  await page.goBack()
  await expect(buttons).toHaveCount(6)
  await patch('Reset')
  await expect(buttons).toHaveCount(3)
})
test('replay paired runs, check outcomes and verify overflow in the expanded mobile view', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 840 })
  await page.goto('./?lang=en#selection')
  const next = page.getByRole('button', { name: 'Next round' })
  await next.click()
  await expect(page.locator('.history tbody tr')).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('.history')).toHaveCount(0)
  for (const [seed, result] of [
    ['16', 'The archive leads'],
    ['11', 'Picking the leader is ahead'],
    ['1', 'Scores are tied'],
  ]) {
    await page.getByRole('slider').fill(seed)
    await page.getByRole('button', { name: 'Finish' }).click()
    await expect(page.locator('.board [role=status]')).toContainText(result)
    await expect(next).toBeDisabled()
  }
  await page.getByRole('button', { name: 'Compare 100 runs' }).click()
  const counts = await page.locator('.summary b').allTextContents()
  expect(counts.map(Number).reduce((a, b) => a + b, 0)).toBe(100)
  await page.locator('summary').click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const bars = await page
    .locator('.score-bar')
    .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y))
  expect(bars[1]).toBeGreaterThan(bars[0])
})
test('both editions expose six distinct primary sources and localized onward routes', async ({ page }) => {
  for (const lang of ['en', 'tr']) {
    await page.goto('./?lang=' + lang + '#research')
    const sources = page.locator('.lab-study h2 a')
    await expect(sources).toHaveCount(6)
    const links = await sources.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href')))
    expect(new Set(links).size).toBe(6)
    expect(links.every((s) => s?.startsWith('https://arxiv.org/abs/'))).toBe(true)
    await expect(page.locator('.siblings a').first()).toHaveAttribute('href', '/rsi/?lang=' + lang)
    await page.locator('.filters select').selectOption({ index: 1 })
    await expect(sources).toHaveCount(2)
  }
})
