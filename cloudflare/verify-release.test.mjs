import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { catalogPages } from "../tools/portfolio/catalog.mjs";
import { buildCodes, repository, site } from "../tools/portfolio/config.mjs";
import { checkCurrent, forOrigin, mirror, requireRelease, retry } from "./verify-release.mjs";

const commit = "1".repeat(40);
const release = { repository, commit, runId: "321", apps: buildCodes.map(code => ({ code })) };

test("production requires the exact repository, SHA, run ID and all apps", () => {
  requireRelease(release, commit, "321");
  for (const difference of [
    { commit: "2".repeat(40) }, { repository: "other/other" }, { runId: "320" },
    { apps: release.apps.slice(1) }, { apps: [...release.apps.slice(1), release.apps[1]] },
  ]) assert.throws(() => requireRelease({...release, ...difference}, commit, "321"));
});

test("the mirror must answer independently, including redirects", async () => {
  const request = forOrigin(mirror, async url => {
    assert.equal(url, mirror + "/ctx/index.html");
    return { url: site + "/ctx/en/pipeline" };
  });
  await assert.rejects(request(site + "/ctx/index.html"), /cross-host/);
  await assert.rejects(request("https://example.org/"), /Unexpected verification URL/);
});

test("unchanged weekly input only skips publishing when both live copies match", async () => {
  const feed = readFileSync(new URL("../weekly-data.json", import.meta.url));
  const source = (other, bytes = feed, stale) => async url => {
    const isCopy = url.startsWith(mirror + "/");
    const file = catalogPages.find(([route]) => new URL(url).pathname === route)?.[1];
    const payload = file ? (isCopy && file === stale ? "outdated" : readFileSync(new URL("../" + file, import.meta.url)))
      : url.endsWith("/weekly-data.json") ? (isCopy ? bytes : feed)
      : JSON.stringify(isCopy ? other : release);
    const response = new Response(payload);
    Object.defineProperty(response, "url", { value: url });
    return response;
  };
  await checkCurrent(commit, source(release));
  for (const [,file] of catalogPages) {
    await assert.rejects(checkCurrent(commit, source(release, feed, file)), /Different live bytes/);
  }
  await assert.rejects(checkCurrent(commit, source({...release, runId: "319"})), /diverged/);
  await assert.rejects(checkCurrent(commit, source(release, Buffer.from("{}"))), /Different live bytes/);
  await assert.rejects(checkCurrent("2".repeat(40), source(release)), /production run/);
});

test("propagation retries are bounded and a persistent failure is thrown", async () => {
  let calls = 0;
  const wait = async () => {};
  await retry(() => { if (++calls < 3) throw Error("old"); }, 3, wait);
  assert.equal(calls, 3);
  await assert.rejects(retry(() => { calls++; throw Error("old"); }, 2, wait), /old/);
  assert.equal(calls, 5);
});

test("only production can publish the fixed Worker after Azure has passed", () => {
  const workflow = readFileSync(new URL("../.github/workflows/azure-static-web-apps-red-tree-06630f303.yml", import.meta.url), "utf8");
  const job = workflow.split("\n  deploy_cloudflare:\n")[1];
  assert.match(job, /needs: build_and_deploy_job/);
  assert.match(job, /github\.ref == 'refs\/heads\/main' && github\.event_name != 'pull_request'/);
  assert.match(job, /environment:\s+name: cloudflare/);
  assert.equal((workflow.match(/secrets\.CLOUDFLARE_API_TOKEN/g) || []).length, 1);
  assert.match(job, /--keep-vars --dry-run[\s\S]+verify-release\.mjs azure[\s\S]+secrets\.CLOUDFLARE_API_TOKEN[\s\S]+--keep-vars\n[\s\S]+verify-release\.mjs cloudflare/);
  const config = JSON.parse(readFileSync(new URL("./wrangler.jsonc", import.meta.url), "utf8"));
  assert.equal(config.name, "aserdargun-com");
  assert.equal(config.workers_dev, true);
  assert.ok(!("routes" in config) && !("route" in config));
});
