import test from "node:test";
import assert from "node:assert/strict";
import { checkRelease } from "./release.mjs";
import { mirror } from "../../cloudflare/verify-release.mjs";
import { buildCodes, repository, site } from "../portfolio/config.mjs";

const published = {
  repository, commit: "a".repeat(40), runId: "123",
  apps: buildCodes.map(code => ({ code, sha: "b".repeat(40) })),
};

function check(azure, cloudflare) {
  const manifests = new Map([[site, azure], [mirror, cloudflare]]);
  return checkRelease(published.commit, published.runId, async (url, options) => {
    const { origin, pathname } = new URL(url);
    assert.equal(pathname, "/portfolio-release.json");
    assert.equal(options.redirect, "error");
    assert.equal(options.cache, "no-store");
    assert.equal(options.headers?.Authorization, undefined);
    assert.ok(manifests.has(origin));
    return { url, status: 200, json: async () => manifests.get(origin) };
  });
}

test("the requested commit and run must be live on both origins", async () => {
  await check(published, published);
  const oldCommit = { ...published, commit: "c".repeat(40) };
  const oldRun = { ...published, runId: "122" };
  await assert.rejects(check(oldCommit, oldCommit), /production run/);
  await assert.rejects(check(oldRun, oldRun), /production run/);
  await assert.rejects(check(published, oldRun), /Cloudflare release/);
});

test("a missing app or a changed artifact with a matching run ID must fail", async () => {
  const incomplete = { ...published, apps: published.apps.slice(1) };
  await assert.rejects(check(incomplete, incomplete), /production run/);
  const changed = structuredClone(published);
  changed.apps[0].sha = "d".repeat(40);
  await assert.rejects(check(published, changed), /Cloudflare release/);
});

test("every main push queues browser checks only after the production mirror", async () => {
  const { readFile } = await import("node:fs/promises");
  const workflow = await readFile(new URL(
    "../../.github/workflows/azure-static-web-apps-red-tree-06630f303.yml", import.meta.url,
  ), "utf8");
  const push = workflow.split("  push:\n")[1].split("  pull_request:")[0];
  assert.match(push, /branches:\s+- main/);
  assert.doesNotMatch(push, /paths/);
  assert.match(workflow, /queue: max/);
  const job = workflow.split("\n  verify_live_apps:\n")[1];
  assert.match(job, /needs: deploy_cloudflare/);
  assert.match(job, /target: \[azure, cloudflare\]/);
  assert.match(job, /github\.sha[\s\S]+github\.run_id[\s\S]+npm test[\s\S]+node summary\.mjs/);
  assert.doesNotMatch(job, /secrets\.|environment:|continue-on-error/);
});
