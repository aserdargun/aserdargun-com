import { expect, test } from "@playwright/test";
import { learnDataset } from "../src/data/learn";

test("TR and EN preserve comparison criteria, original records and navigation", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/?lang=tr");
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
  await expect(page.locator("h1")).toContainText("karşılaştır");
  expect(await page.locator(".comparison-row").first().evaluate(e => e.getBoundingClientRect().top)).toBeLessThan(844);
  await page.locator(".aia-answers button").nth(1).click();
  await page.locator(".aia-first a").first().click();
  await expect(page.locator(".comparison-row")).toHaveCount(1);
  await page.locator(".comparison-row .verification-cell button").first().click();
  await expect(page.locator(".evidence-panel a").first()).toBeVisible();
  await page.getByTestId("aia-language").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator(".comparison-row")).toHaveCount(1);
  await expect(page.locator(".comparison-row")).toContainText("Multimodal input");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("a Turkish lesson, quiz, recall and progress keep their language", async ({ page }) => {
  await page.goto("/learn?lang=tr");
  await expect(page.locator(".learn-card")).toHaveCount(15);
  await expect(page.locator(".learn-card").first()).toHaveAttribute("href", /lang=tr/);
  await page.locator(".learn-card").first().click();
  await expect(page.locator(".learn-quiz__heading")).toHaveText("Kendini sına");
  await page.locator(".learn-quiz__option").first().click();
  await page.getByRole("button", { name: "Yanıtı kontrol et" }).click();
  await expect(page.locator(".learn-quiz__feedback")).toBeVisible();
  await page.locator(".learn-grade__primary").click();
  await page.locator(".learn-grade__btn--q4").click();
  await page.goto("/learn/stats?lang=tr");
  await expect(page.locator(".learn-stats__big").first()).toContainText("1 / 15");
  await page.getByTestId("aia-language").click();
  await expect(page.locator("h1")).toContainText("What you have learned");
  await expect(page.locator(".learn-stats__big").first()).toContainText("1 / 15");
});

test("every Turkish concept has an example, review question and primary links", async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 844 });
  for (const concept of learnDataset.concepts) {
    await page.goto("/learn/" + concept.id + "?lang=tr");
    await expect(page.locator("html")).toHaveAttribute("lang", "tr");
    await expect(page.locator("h1")).not.toHaveText(concept.title);
    await expect(page.locator(".learn-example h2")).toHaveText("Çözümlü örnek");
    await expect(page.locator(".learn-quiz__prompt")).toHaveCount(1);
    await expect(page.locator(".learn-concept__references a")).toHaveCount(concept.referenceIds.length);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});
