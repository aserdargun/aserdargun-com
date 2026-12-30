import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { publicCodes } from "../portfolio/config.mjs";
import { isMain, readJson } from "../portfolio/files.mjs";

const profiles = ["tr-desktop", "tr-mobile", "en-desktop", "en-mobile"];

export function summarize(report) {
  const expected = new Set(publicCodes.flatMap(code => profiles.map(profile => code + "/" + profile)));
  const total = expected.size;
  const retried = [];
  const invalid = [];
  for (const suite of report.suites) {
    for (const spec of suite.specs) {
      const code = spec.title.split(" | ")[0];
      for (const test of spec.tests) {
        const id = code + "/" + test.projectName;
        if (!expected.has(id)) invalid.push(id);
        if (test.results.at(-1)?.status === "passed") {
          expected.delete(id);
          if (test.results.length > 1) retried.push(id);
        }
      }
    }
  }
  return { total, passed: total - expected.size, missingOrFailed: [...expected], invalid, retried };
}

if (isMain(import.meta)) {
  const { LIVE_REPORT, LIVE_TARGET, LIVE_COMMIT, AZURE_RUN_ID, GITHUB_STEP_SUMMARY } = process.env;
  const report = readJson(join(LIVE_REPORT, "results.json"));
  const checks = summarize(report);
  const result = { target: LIVE_TARGET, commit: LIVE_COMMIT, azureRun: AZURE_RUN_ID, ...checks };
  writeFileSync(join(LIVE_REPORT, "coverage.json"), JSON.stringify(result, null, 2) + "\n");
  const lines = [
    "### " + LIVE_TARGET + " browser checks",
    "", LIVE_COMMIT + " · Azure run " + AZURE_RUN_ID,
    "", checks.passed + "/" + checks.total + " interactions passed across " +
      publicCodes.length + " apps, Turkish and English entry points, desktop and mobile.",
  ];
  if (checks.retried.length) lines.push("", "Passed on retry — " + checks.retried.join(", "));
  if (checks.missingOrFailed.length) lines.push("", "Missing or failed — " + checks.missingOrFailed.join(", "));
  if (checks.invalid.length) lines.push("", "Unexpected or repeated test identifiers found.");
  if (GITHUB_STEP_SUMMARY) appendFileSync(GITHUB_STEP_SUMMARY, lines.join("\n") + "\n");
  console.log(lines.join("\n"));
  if (checks.missingOrFailed.length || checks.invalid.length || report.errors.length) process.exitCode = 1;
}
