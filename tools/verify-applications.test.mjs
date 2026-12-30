import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { hasDistinctEcbSource } from "./cld-evidence.mjs";
import { createHash } from "node:crypto";
import { readApplicationRelease, readPortfolio } from "./portal-release.mjs";

const app = {
  code: "aos", path: "/aos/", sha: "a".repeat(40), repository: "aserdargun/aserdargun-com",
  files: 1, bytes: 3, sha256: "b".repeat(64), indexSha256: createHash("sha256").update("AOS").digest("hex"),
};
const release = { repository: app.repository, commit: "c".repeat(40), runId: "123", apps: [app] };
const fixture = (marker, html = "AOS") => async address => {
  assert.ok(address.startsWith("https://aserdargun.com/aos/"));
  return address.endsWith("index.html") ? new Response(html) : Response.json(marker);
};
test("the application must match both the live index and the portal manifest", async () => {
  const read = (marker, html) => readApplicationRelease("aos", release, fixture(marker, html));
  assert.equal((await read(app)).sha, app.sha);
  await assert.rejects(read(app, "stale"), /does not match/);
  await assert.rejects(read({ ...app, sha: "f".repeat(40) }), /does not match/);
  await assert.rejects(read({ ...app, code: "dtr" }), /does not match/);
  for (const key of ["bytes", "files"]) {
    await assert.rejects(read({ ...app, [key]: app[key] + 1 }), /does not match/);
  }
  await assert.rejects(readApplicationRelease("ctm", release), /Unknown/);
});
test("only a successful portal deployment on main can confirm the live run", async () => {
  const run = { head_sha: release.commit, head_branch: "main", conclusion: "success",
    path: ".github/workflows/azure-static-web-apps-red-tree-06630f303.yml" };
  const check = diff => readPortfolio(async url => Response.json(
    url.endsWith("/123") ? { ...run, ...diff } : release), "fixture");
  assert.deepEqual(await check({}), release);
  await assert.rejects(check({ path: ".github/workflows/aos-validate.yml" }), /do not match/);
  await assert.rejects(check({ conclusion: "failure" }), /do not match/);
  await assert.rejects(check({ head_sha: app.sha }), /do not match/);
});

test("CLD counts the dated ECB observation exactly once and checks its provenance", () => {
  const data = (name) => JSON.parse(readFileSync(new URL("../apps/cld/src/data/" + name, import.meta.url), "utf8"));
  const archive = data("sources.json");
  const observation = data("reference-rate.json");
  const { rate, source } = observation;
  assert.equal(hasDistinctEcbSource(archive, observation), true);
  assert.equal(hasDistinctEcbSource(archive, null), false);
  assert.equal(hasDistinctEcbSource([...archive, { id: source.id }], observation), false);
  assert.equal(hasDistinctEcbSource([...archive, { url: source.url }], observation), false);
  for (const change of [{ rate: 0 }, { sourceId: "other" }, { date: "2001-11-02" }, { base: "USD" }]) {
    assert.equal(hasDistinctEcbSource(archive, { source, rate: { ...rate, ...change } }), false);
  }
  for (const change of [{ accessedAt: "2000-01-01" }, { accessedAt: "2026-02-30" }, { url: "https://example.org" }]) {
    assert.equal(hasDistinctEcbSource(archive, { rate, source: { ...source, ...change } }), false);
  }
});
