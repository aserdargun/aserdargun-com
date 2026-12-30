// The static HTML defaults to Iowa. Read the region inside the priced table.
import { chromium } from '../../apps/cld/node_modules/playwright/index.mjs'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const sources = JSON.parse(readFileSync('apps/cld/src/data/sources.json'))
const browser = await chromium.launch()
async function get(name) {
  const id = 'gcp-' + name + '-pricing'
  const url = sources.find(x => x.id === id).url
  const page = await browser.newPage({ viewport: { width: 1600, height: 970 }, locale: 'en-US' })
  page.setDefaultTimeout(25000)
  try {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 80000 })
    if (!response.ok() || !['cloud.google.com','docs.cloud.google.com'].includes(new URL(page.url()).hostname)) throw Error('source unavailable')
    const selector = page.locator('[role=combobox]:visible').first()
    await selector.waitFor()
    const decline = page.getByRole('button', {name:/reject all|no thanks|^decline$/i}).first()
    if (await decline.isVisible()) await decline.click()
    await selector.click()
    await page.locator('[role=option][data-value*="Belgium"]:visible').first().click()
    await page.getByText('Belgium (europe-west1)',{exact:true}).filter({visible:true}).first().waitFor()
    if (name === 'storage') {
      await page.getByText('Monthly',{exact:true}).filter({visible:true}).first().click()
      await page.getByText(/1 gibibyte month/i).filter({visible:true}).first().waitFor()
    }
    await page.waitForTimeout(1500)
    const text = (await page.locator('body').innerText()).replace(/\s+/g,' ')
    if (!text.includes('Belgium (europe-west1)')) throw Error('missing Belgian price view')
    writeFileSync(join(process.env.WEEKLY_WORK,id),text)
    return true
  } catch (e) {
    console.warn(id, String(e).split('\n')[0])
    return false
  } finally { await page.close() }
}
try {
  for (const group of [['compute'],['storage','sql'],['gpu','run']]) {
    await Promise.all(group.map(async name => { if (!await get(name)) await get(name) }))
  }
} finally { await browser.close() }
