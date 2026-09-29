import { test, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import fs from 'node:fs/promises';
const evidence = process.env.DTR_EVIDENCE_DIR;
const errors = new WeakMap<Page, string[]>();
test.beforeEach(async ({ page }) => {
  const list: string[] = [];
  errors.set(page, list);
  page.on('pageerror', (e) => list.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') list.push(m.text());
  });
  await page.goto('/?lang=tr');
  await expect(page).toHaveTitle('DTR — Digital Triplet Laboratory');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
  await expect(page.locator('vite-error-overlay')).toHaveCount(0);
});
async function step(page: Page, n: number) {
  for (let i = 0; i < n; i++) await page.getByRole('button', { name: '+1 s', exact: true }).click();
}
async function downloadReport(page: Page) {
  const promise = page.waitForEvent('download');
  await page.getByRole('button', { name: /JSON indir|Export JSON/ }).click();
  const download = await promise;
  expect(download.suggestedFilename()).toMatch(/^dtr-.*\.json$/);
  const stream = await download.createReadStream();
  let json = '';
  for await (const chunk of stream!) json += chunk.toString();
  return JSON.parse(json);
}
test('nominal → resistance → twin experiment → explicit approval → outcome → JSON', async ({
  page,
}) => {
  await page.getByRole('button', { name: '02 Direnç değişimi' }).click();
  await step(page, 20);
  await expect(page.getByTestId('clock')).toHaveText('t = 20.0 s');
  await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(3);
  await page.getByRole('radio', { name: 'Daha yüksek', exact: true }).check();
  await expect(page.getByRole('button', { name: 'Simülasyonda uygula' })).toBeDisabled();
  await page.getByRole('button', { name: 'Seçili adayı onayla' }).click();
  await expect(page.getByRole('button', { name: 'Simülasyonda uygula' })).toBeEnabled();
  await page.getByRole('button', { name: 'Simülasyonda uygula' }).click();
  await page.getByRole('button', { name: '60 saniyelik sonucu hesapla' }).click();
  await expect(page.getByText('Pencere tamamlandı', { exact: true })).toBeVisible();
  const report = await downloadReport(page);
  expect(report.run.outcomes[0].completed).toBe(true);
  expect(report.run.outcomes[0].actual.at(-1).flow).toBeLessThan(35);
  expect(report.run.outcomes[0].predicted.at(-1).flow).toBeGreaterThan(42);
  expect(report.run.approvals[0].status).toBe('applied');
  if (evidence) {
    await fs.mkdir(evidence, { recursive: true });
    await page.screenshot({ path: `${evidence}/dtr-outcome-1440.png`, fullPage: true });
  }
});
test('all six scenarios have executable distinct mechanisms and comparison results', async ({
  page,
}) => {
  const names = [
    '01 Nominal',
    '02 Direnç değişimi',
    '03 Sensör sapması',
    '04 Veri kesintisi',
    '05 Model uyumsuzluğu',
    '06 Hedef çatışması',
  ];
  const reports = [];
  for (const name of names) {
    await page.getByRole('button', { name, exact: true }).click();
    await step(page, 16);
    await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
    reports.push(await downloadReport(page));
  }
  expect(reports[0].run.observation.flow).toBeGreaterThan(37);
  expect(reports[1].run.plant.parameters.resistance).toBe(0.025);
  expect(reports[2].run.plant.flow - reports[2].run.observation.flow).toBeGreaterThan(5.8);
  expect(reports[3].run.observation.quality).toBe('missing');
  expect(reports[3].run.activeRecommendation.preferred).toBeNull();
  expect(reports[4].run.twin.model.parameters.shutoff).toBe(50);
  expect(reports[4].run.plant.parameters.shutoff).toBe(42);
  expect(reports[5].run.activeRecommendation.preferred).toBeNull();
  expect(reports[5].run.activeRecommendation.branches[2].result.reasons).toContain('range');
});
test('play, pause, fixed step, reset while playing and language preserve state', async ({
  page,
}) => {
  await page.getByRole('combobox', { name: 'Hız', exact: true }).selectOption('10');
  await page.getByRole('button', { name: 'İlk deneyi başlat', exact: true }).click();
  await expect(page.getByTestId('clock')).not.toHaveText('t = 0.0 s');
  await page.getByRole('button', { name: 'Duraklat', exact: true }).click();
  const before = await page.getByTestId('clock').textContent();
  await page.waitForTimeout(250);
  await expect(page.getByTestId('clock')).toHaveText(before!);
  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(page.getByTestId('clock')).toHaveText(before!);
  await expect(page.getByRole('heading', { name: 'From observation to decision.' })).toBeVisible();
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.waitForTimeout(300);
  await expect(page.getByTestId('clock')).toHaveText('t = 0.0 s');
  await step(page, 1);
  await expect(page.getByTestId('clock')).toHaveText('t = 1.0 s');
});
test('parameters, model version, approval invalidation, rejection and readonly replay', async ({
  page,
}) => {
  await page.getByRole('slider', { name: /Pompa hızı/ }).press('ArrowRight');
  await page.getByRole('spinbutton', { name: /Debi hedefi/ }).fill('40');
  await page.getByRole('spinbutton', { name: /Basınç sınırı/ }).fill('4');
  await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
  await page.getByRole('button', { name: 'Seçili adayı onayla' }).click();
  await step(page, 1);
  await expect(page.getByRole('button', { name: 'Simülasyonda uygula' })).toBeDisabled();
  await page.getByText('Model parametresi ve yeni sürüm', { exact: true }).click();
  await page.getByLabel('H₀ (m)').fill('42');
  await page.getByRole('button', { name: 'Ayrı sürüm oluştur' }).click();
  await expect(page.locator('.twin .panel-tag')).toHaveText('v1.1');
  await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
  await page.getByRole('button', { name: 'Reddet', exact: true }).click();
  const report = await downloadReport(page);
  expect(report.run.approvals.at(-1).disposition).toBe('rejected');
  expect(report.run.plant.speed).toBe(0.9);
  expect(report.run.models).toHaveLength(2);
  await page.getByRole('slider', { name: 'Kayıtlı anı incele', exact: true }).press('Home');
  await expect(page.getByText('Geçmiş / salt okunur', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'İkizde üç alternatifi dene' })).toHaveCount(0);
  await expect(page.getByTestId('clock')).toHaveText('t = 0.0 s');
  await page.getByRole('button', { name: 'Mevcut ana dön', exact: true }).click();
  await expect(page.getByTestId('clock')).toHaveText('t = 1.0 s');
});
test('data gaps, delayed timestamps and recovery', async ({ page }) => {
  await page.getByRole('button', { name: '04 Veri kesintisi' }).click();
  await step(page, 12);
  await expect(page.getByText('Veri eksik', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
  await expect(page.getByText(/Uygun aday yok/)).toBeVisible();
  await step(page, 12);
  await expect(page.getByText('Gecikmiş ölçüm', { exact: true })).toBeVisible();
  await expect(page.locator('.sensor-strip')).toContainText('Yaş 5 s');
  await expect(page.locator('.sensor-strip')).toContainText('Örnekleme t=19 s');
  await step(page, 12);
  await expect(page.getByText('Güncel ölçüm', { exact: true })).toBeVisible();
  const sensorPath = await page.locator('.sensor-line').getAttribute('d');
  expect(sensorPath!.match(/M/g)).toHaveLength(3);
  await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
  await expect(page.getByRole('button', { name: 'Seçili adayı onayla' })).toBeEnabled();
});
for (const width of [320, 390, 768, 1440])
  test(`TR/EN laboratory, comparison and method at ${width}px, keyboard and layout`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'İçeriğe geç' })).toBeFocused();
    await page.keyboard.press('Enter');
    for (const language of ['TR', 'EN']) {
      await page.getByRole('button', { name: language, exact: true }).click();
      await step(page, 1);
      await page
        .getByRole('button', { name: /İkizde üç alternatifi dene|Test three alternatives in twin/ })
        .click();
      await expect(page.getByRole('table')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      const chart = page.locator('.chart-wrap');
      await expect(chart).toContainText('m³/h');
      await expect(chart).toContainText('t (s)');
      await page
        .getByRole('button', { name: /^Deney karşılaştırması$|^Experiment comparison$/ })
        .click();
      await expect(page.getByRole('table')).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.getByRole('button', { name: /^Kavramlar ve yöntem$|^Concepts & method$/ }).click();
      await expect(
        page.getByRole('heading', { name: /Kaynak kaydı|Source registry/ }),
      ).toBeVisible();
      await expect(page.locator('.sources a')).toHaveCount(5);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.getByRole('button', { name: /^Laboratuvar$|^Laboratory$/ }).click();
    }
    if (evidence) {
      await fs.mkdir(evidence, { recursive: true });
      await page.getByRole('button', { name: 'TR', exact: true }).click();
      await page.getByRole('button', { name: 'Sıfırla', exact: true }).click();
      await step(page, 30);
      await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
      await page.screenshot({ path: `${evidence}/dtr-lab-${width}.png`, fullPage: true });
    }
  });

test('numeric keyboard editing, candidate selection and approval scope', async ({ page }) => {
  const goal = page.getByRole('spinbutton', { name: /Debi hedefi/ });
  await goal.focus();
  await goal.press('ControlOrMeta+A');
  await goal.pressSequentially('43');
  await goal.press('Enter');
  await expect(goal).toHaveValue('43');
  const pressure = page.getByRole('spinbutton', { name: /Basınç sınırı/ });
  await pressure.fill('3.6');
  await pressure.press('Enter');
  await page.getByRole('button', { name: 'İkizde üç alternatifi dene' }).click();
  await page.getByRole('radio', { name: 'Daha yüksek', exact: true }).check();
  await page.getByRole('button', { name: 'Seçili adayı onayla' }).click();
  await expect(page.getByRole('button', { name: 'Simülasyonda uygula' })).toBeEnabled();
  await page.getByRole('radio', { name: 'Mevcut ayarı koru', exact: true }).check();
  await page.getByRole('radio', { name: 'Daha yüksek', exact: true }).check();
  await expect(page.getByRole('button', { name: 'Simülasyonda uygula' })).toBeDisabled();
  await page.getByText('Bu önerinin kanıtı, varsayımları ve sınırları', { exact: true }).click();
  await expect(page.locator('.provenance')).toContainText('FT-101');
  await expect(page.locator('.provenance')).toContainText('t=0 s');
});

for (const language of ['en', 'tr']) {
  test(`portfolio entry opens directly in ${language}`, async ({ page }) => {
    await page.goto(`/?lang=${language}`);
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', language);
  });
}

test('the entry point opens in English without a parameter', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
