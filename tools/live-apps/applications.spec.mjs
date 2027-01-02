import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { applicationUrl } from "../application-links.mjs";
import { publicCodes, site } from "../portfolio/config.mjs";
import { actions } from "./interactions.mjs";
import { mirror } from "../../cloudflare/verify-release.mjs";

const origins = new Map([["azure", site], ["cloudflare", mirror], ["preview", "http://127.0.0.1:4191"]]);
const origin = origins.get(process.env.LIVE_TARGET);
assert.ok(origin, "LIVE_TARGET must be azure, cloudflare or preview");
const catalog = JSON.parse(readFileSync(new URL("../../data/living-system.json", import.meta.url)));
assert.deepEqual(catalog.applications.map(app => app.code).sort(), publicCodes);
assert.deepEqual(Object.keys(actions).sort(), publicCodes, "Every public app needs a live interaction");

async function checkScreen(page, { code, languages }, locale) {
  await expect(page).toHaveURL(url => url.origin === origin && url.pathname.startsWith("/" + code + "/"));
  expect(languages).toContain(locale);
  await expect(page.locator("html")).toHaveAttribute("lang", locale);
  const bar = page.locator("aserdargun-nav");
  await expect(bar).toHaveAttribute("lang", locale);
  await expect(bar.locator(".home")).toHaveAttribute("href", locale === "tr" ? "/tr/" : "/");
  await expect(bar.locator("[hreflang=" + locale + "]")).toHaveAttribute("aria-current", "true");
  // Voice commands can refer to the visible abbreviation in either language.
  await expect(bar.locator("[hreflang=tr]")).toHaveAccessibleName(/^TR\b.+/);
  await expect(bar.locator("[hreflang=en]")).toHaveAccessibleName(/^EN\b.+/);
  await expect(bar.locator(".identity img")).toHaveAttribute("src", "/icons/apps/" + code + ".svg");
  // Hydration can add a second favicon via rel="shortcut icon".
  await expect(page.locator('link[rel~="icon"]')).toHaveCount(1);
  await expect(page.locator('link[rel="icon"][href="/icons/apps/' + code + '.svg"]')).toHaveCount(1);
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute("href", "/icons/apps/" + code + ".png");
  await expect(page.locator("body")).toContainText(/\S.{60}/s, { useInnerText: true });
  await expect(page.locator("body")).not.toContainText(
    /Application error: a client-side exception|Unexpected Application Error!|Worker threw exception|This page could not be found/,
  );
  await expect(page.locator("vite-error-overlay, [data-nextjs-error-overlay]")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
}

for (const app of catalog.applications) {
  test(app.code + " | " + app.title.en, async ({ page }, info) => {
    const locale = info.project.name.slice(0, 2);
    const source = new URL(applicationUrl(app, locale));
    const url = new URL(source.pathname + source.search, origin);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") errors.push(message.text().slice(0, 200));
    });
    page.on("response", response => {
      if (response.status() >= 400) errors.push(response.status() + " " + new URL(response.url()).pathname);
    });
    page.on("requestfailed", request => {
      const failure = request.failure()?.errorText;
      if (failure !== "net::ERR_ABORTED") errors.push(failure + " " + new URL(request.url()).pathname);
    });
    // No account, service worker, state-changing calls or fallback between
    // deployments. Keep all interactions on the selected origin.
    await page.route("**/*", route => {
      const request = route.request();
      const target = new URL(request.url());
      if (!["GET", "HEAD", "OPTIONS"].includes(request.method()) ||
          (request.isNavigationRequest() && target.origin !== origin) ||
          (target.origin !== origin && [site, mirror].includes(target.origin)) ||
          target.hostname.endsWith(".azurestaticapps.net")) {
        errors.push("Blocked unexpected request to " + target.hostname + target.pathname);
        return route.abort();
      }
      return route.continue();
    });

    const response = await page.goto(url.href, { waitUntil: "domcontentloaded" });
    expect(response.status()).toBe(200);
    await checkScreen(page, app, locale);
    const bar = page.locator("aserdargun-nav");
    await bar.locator("button").click();
    await expect(bar.locator(".list a")).toHaveCount(publicCodes.length);
    const query = bar.getByRole("searchbox");
    await query.fill("gpu");
    await expect(bar.locator('.list a[href^="/gpu/"]')).toBeVisible();
    await query.press("Escape");
    await expect(bar.locator(".list")).toBeHidden();
    await actions[app.code](page, locale);
    await checkScreen(page, app, locale);
    const other = locale === "tr" ? "en" : "tr";
    await bar.locator("[hreflang=" + other + "]").click();
    await checkScreen(page, app, other);
    expect(errors).toEqual([]);
  });
}
