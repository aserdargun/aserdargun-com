import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Expected strings come from the lab's own canonical sources, never from prose
// invented here: the manifest owns routes, titles and the evidence policy.
const manifest = JSON.parse(
  readFileSync(fileURLToPath(new URL('../lab.manifest.json', import.meta.url)), 'utf8'),
) as {
  tagline: Record<string, string>;
  experiments: { id: string; title: Record<string, string>; route: string }[];
  evidencePolicy: { allowedKinds: string[] };
  evidence: { kind: string }[];
};

const experiment = (id: string) => {
  const found = manifest.experiments.find((x) => x.id === id);
  if (!found) throw new Error(`Unknown manifest experiment: ${id}`);
  return found;
};

/** Presses Tab until the target control holds focus, proving tab order reaches it. */
async function tabTo(page: import('@playwright/test').Page, selector: string) {
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    if (await page.locator(selector).evaluate((el) => el === document.activeElement).catch(() => false))
      return;
  }
  throw new Error(`Tab order never reached ${selector}`);
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(manifest.tagline.en);
});

test('every manifest experiment route loads its own experiment and heading', async ({ page }) => {
  for (const declared of manifest.experiments) {
    await page.goto(declared.route);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(manifest.tagline.en);
    // The loaded-experiment status is the routing surface a reader sees first.
    await expect(page.locator('.experiment-status b')).toHaveText(declared.title.en);
    await expect(page.locator('.lab-toolbar')).toBeVisible();
  }
});

test('language controls change the rendered locale in both directions', async ({ page }) => {
  const heading = page.getByRole('heading', { level: 1 });
  await page.getByRole('button', { name: 'TR', exact: true }).click();
  await expect(heading).toHaveText(manifest.tagline.tr);
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  // The language choice is carried in the URL so a reload keeps the locale.
  await expect(page).toHaveURL(/[?&]lang=tr(&|$)/);

  await page.getByRole('button', { name: 'EN', exact: true }).click();
  await expect(heading).toHaveText(manifest.tagline.en);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');

  await page.goto('/?lang=tr');
  await expect(heading).toHaveText(manifest.tagline.tr);
});

test('the step control is reachable and operable by keyboard alone', async ({ page }) => {
  // Step is only enabled once the experiment has requests to advance.
  await page.goto(experiment('single').route);
  const clock = page.getByTestId('clock');
  const seconds = async () => Number((await clock.innerText()).replace(' s', ''));
  await expect(clock).toHaveText('0.000 s');

  await tabTo(page, '.playback [data-ils-action="step"]');
  // The clock reports the time at the start of the most recent tick, so the
  // assertion is monotone progression rather than a hardcoded tick label.
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect.poll(seconds).toBeGreaterThan(0);
  const advanced = await seconds();
  await page.keyboard.press('Enter');
  await expect.poll(seconds).toBeGreaterThan(advanced);

  // Reset is the paired control and must be equally keyboard-operable.
  await tabTo(page, '.playback [data-ils-action="reset"]');
  await page.keyboard.press('Enter');
  await expect(clock).toHaveText('0.000 s');
});

test('rendered evidence never claims a kind the evidence policy forbids', async ({ page }) => {
  await page.goto(experiment('kv').route);
  // The shared shell exposes each evidence record's kind as a data attribute,
  // so this checks the shipped contract instead of any numeric result.
  const kinds = await page.locator('[data-evidence-kind]').evaluateAll((nodes) =>
    nodes.map((n) => n.getAttribute('data-evidence-kind')),
  );
  expect(kinds.length).toBeGreaterThan(0);
  for (const kind of kinds) {
    expect(manifest.evidencePolicy.allowedKinds).toContain(kind);
    expect(kind).not.toBe('measured');
  }
  for (const record of manifest.evidence)
    expect(manifest.evidencePolicy.allowedKinds).toContain(record.kind);
  await expect(page.locator('.ils-policy')).not.toBeEmpty();
});

test('the comparison button runs the policies and publishes a result table', async ({ page }) => {
  // The comparison is a published capability and the table's whole point. The
  // unit suite proves the numbers it computes; only the browser can prove the
  // worker actually starts, answers and reaches the table. The panel itself
  // lives behind the Metrics mode, so the test walks the real reader path:
  // open the mode, press the button, read the published rows.
  await page.goto(experiment('burst').route);
  await page.locator('.mode-nav').getByRole('button', { name: 'Metrics' }).click();
  await page.getByRole('button', { name: 'Compare policies' }).click();

  const table = page.getByTestId('comparison');
  await expect(table).toBeVisible();
  // One row per surviving policy/slot pair; the grid is the one the core owns.
  const rows = table.locator('tbody tr');
  await expect(rows).toHaveCount(4);
  // The header promises a comparison, so the rows must differ in policy even
  // where a workload leaves some numbers identical.
  await expect(rows.locator('td:first-child')).toHaveText([
    'Static-like · 1',
    'Static-like · 4',
    'Continuous-like · 4',
    'Fairness-oriented · 4',
  ]);
  // Every latency and rate cell is filled: the table must never publish a
  // blank metric, which is the shape a broken worker would leave behind.
  for (const column of [1, 2, 3, 5, 6]) {
    const text = await rows.locator(`td:nth-child(${column + 1})`).allInnerTexts();
    expect(text.every((v) => v.trim().length > 0), `column ${column}`).toBe(true);
  }
});

test('the chapter that teaches a phase links to the scene that teaches it', async ({ page }) => {
  // The related-learning block carries the current chapter's GPU counterpart.
  // A chapter about KV cache or streaming teaches runtime memory, so it must
  // reach the memory scene; the matrix scene teaches the opposite mechanism.
  const scene = async () => {
    const href = await page
      .locator('nav.ils-related a[href*="gex.aserdargun.com"]')
      .getAttribute('href');
    return new URL(href!).pathname;
  };
  await page.goto('/?lesson=token-flow-101&chapter=4');
  expect(await scene()).toBe('/gex/tensor');
  await page.goto('/?lesson=token-flow-101&chapter=5');
  expect(await scene()).toBe('/gex/memory');
  await page.goto('/?lesson=token-flow-101&chapter=7');
  expect(await scene()).toBe('/gex/memory');
});

test('the address bar names the chapter the reader is on', async ({ page }) => {
  // The chapter parameter is the only address that identifies a position
  // inside the lesson, and the manifest publishes a route for it. A reader who
  // moves between chapters must end up with an address that names the chapter
  // on screen, or a link copied from the address bar opens a different chapter
  // than the one that was read.
  await page.goto('/?lesson=token-flow-101&chapter=4');
  await expect(page.locator('.lesson-top .mono')).toHaveText('05 / 10');

  await page.locator('.lesson-top button[aria-label="Next chapter"]').click();
  await expect(page.locator('.lesson-top .mono')).toHaveText('06 / 10');
  await expect(page).toHaveURL(/[?&]chapter=5(&|$)/);

  // The address alone restores the chapter that was read.
  await page.reload();
  await expect(page.locator('.lesson-top .mono')).toHaveText('06 / 10');
});

test('desktop and mobile viewports render without horizontal overflow', async ({ page }) => {
  for (const size of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(size);
    await page.goto(experiment('burst').route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('#laboratory')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
      size.width,
    );
  }
});
