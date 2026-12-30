import test from "node:test";
import assert from "node:assert/strict";
import { publicCodes } from "../portfolio/config.mjs";
import { summarize } from "./summary.mjs";

const suite = () => ({
  suites: [{ specs: publicCodes.map(code => ({
    title: code + " | Application",
    tests: ["tr-desktop", "en-desktop", "tr-mobile", "en-mobile"].map(projectName =>
      ({ projectName, results: [{ status: "passed" }] })),
  })) }],
});

test("all four flows must run for each published application", () => {
  const report = suite();
  assert.equal(summarize(report).passed, publicCodes.length * 4);
  const [app, other] = report.suites[0].specs;
  app.tests.pop();
  other.tests.push(other.tests[0]);
  const result = summarize(report);
  assert.equal(result.passed, result.total - 1);
  assert.deepEqual(result.missingOrFailed, [publicCodes[0] + "/en-mobile"]);
  assert.deepEqual(result.invalid, [publicCodes[1] + "/tr-desktop"]);
});

test("skipped, failed and retried checks remain distinguishable", () => {
  const report = suite();
  const [skipped, failed, retried] = report.suites[0].specs[0].tests;
  skipped.results = [{ status: "skipped" }];
  failed.results = [{ status: "failed" }];
  retried.results.unshift({ status: "failed" });
  const result = summarize(report);
  assert.equal(result.missingOrFailed.length, 2);
  assert.deepEqual(result.retried, [publicCodes[0] + "/tr-mobile"]);
});
