import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

// The Azure Static Web Apps configuration is the only place the published
// Content-Security-Policy is written, and the host applies it in production
// only. The local preview server does not, so a policy violation could reach
// the live site without any local run ever seeing it. This spec sends the
// published policy with the document, which is what the browser applies to
// every subresource, and fails on the unhandled errors the policy produces.
const policy = JSON.parse(
  readFileSync(new URL("../../public/staticwebapp.config.json", import.meta.url), "utf8"),
).globalHeaders as Record<string, string>;

test("the exhibit loads under the published Content-Security-Policy", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", async (route) => {
    const response = await route.fetch();
    await route.fulfill({
      response,
      headers: { ...response.headers(), ...policy },
    });
  });

  await page.goto("/?lang=en&condition=normal&view=cutaway");
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toContainText("P-101");
  await page.waitForTimeout(3000);

  expect(errors).toEqual([]);
});

test("the published policy still forbids eval", async () => {
  expect(policy["Content-Security-Policy"]).toContain("script-src 'self'");
  expect(policy["Content-Security-Policy"]).not.toContain("unsafe-eval");
});
