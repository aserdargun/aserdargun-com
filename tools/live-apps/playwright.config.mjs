import { defineConfig } from "@playwright/test";
import { resolve } from "node:path";

const output = resolve(process.env.LIVE_REPORT || "test-results");
const projects = [];
for (const language of ["tr", "en"]) {
  for (const mobile of [false, true]) {
    projects.push({
      name: language + (mobile ? "-mobile" : "-desktop"),
      use: {
        locale: language === "tr" ? "tr-TR" : "en-US",
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
        isMobile: mobile,
        hasTouch: mobile,
      },
    });
  }
}

export default defineConfig({
  testMatch: "applications.spec.mjs",
  ...(process.env.LIVE_TARGET === "preview"
    ? { webServer: { command: "node ../portfolio/preview.mjs", url: "http://127.0.0.1:4191/", reuseExistingServer: false } }
    : { globalSetup: "./release.mjs" }),
  projects,
  fullyParallel: true,
  workers: 2,
  forbidOnly: true,
  retries: 1,
  timeout: 65_000,
  expect: { timeout: 15_000 },
  use: {
    serviceWorkers: "block",
    navigationTimeout: 30_000,
    actionTimeout: 20_000,
    screenshot: "only-on-failure",
    launchOptions: { args: ["--enable-webgl", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
  },
  outputDir: resolve(output, "failures"),
  reporter: [["line"], ["json", { outputFile: resolve(output, "results.json") }]],
});
