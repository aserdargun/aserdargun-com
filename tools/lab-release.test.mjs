import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { validateReleaseManifest as validateAgora } from "../apps/agr/scripts/release-contract.mjs";
import { validateReleaseManifest as validateWorld } from "../apps/wml/scripts/release-contract.mjs";
import { verifyLive } from "./lab-release/live.mjs";
import { createReleaseServer } from "./lab-release/server.mjs";
import { write } from "./portfolio/files.mjs";

const commit = "c".repeat(40);
const bodies = {
  "index.html": ["<h1>Lab</h1>", "text/html"],
  "favicon.svg": ["<svg/>", "image/svg+xml"],
  "staticwebapp.config.json": ["{}", "application/json"],
};
function release(application) {
  const assets = Object.entries(bodies).map(([path, [body]]) => ({
    path, bytes: Buffer.byteLength(body), sha256: createHash("sha256").update(body).digest("hex"),
  }));
  return { application, assets, commit, builtAt: "2026-01-01T00:00:00.000Z" };
}

test("shared release tools cannot accept the other lab's identity", () => {
  validateAgora(release("AGR"));
  validateWorld(release("WML"));
  assert.throws(() => validateAgora(release("WML")), /AGR/);
  assert.throws(() => validateWorld(release("AGR")), /WML/);
});

test("the standalone verifier checks content, MIME and commit without fetching the Azure config", async () => {
  const args = ["https://lab.example", commit];
  const verify = (alter = {}) => verifyLive("AGR", args, async url => {
    const name = url.pathname.slice(1);
    if (name === "release.json") return Response.json(release("AGR"));
    assert.notEqual(name, "staticwebapp.config.json");
    const [body, mime] = alter[name] ?? bodies[name];
    return new Response(body, { headers: { "Content-Type": mime } });
  });
  assert.equal((await verify()).verifiedAssets, 2);
  await assert.rejects(verify({ "index.html": ["changed", "text/html"] }), /hash mismatch/);
  await assert.rejects(verify({ "favicon.svg": ["<svg/>", "text/html"] }), /Incorrect MIME/);
  args[1] = "d".repeat(40);
  await assert.rejects(verify(), /commit does not match/);
});

test("the preview serves nested directory indexes, SPA fallback, headers and true missing assets", async t => {
  const root = mkdtempSync(path.join(tmpdir(), "lab-preview-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  write(path.join(root, "staticwebapp.config.json"), JSON.stringify({
    globalHeaders: { "X-Preview": "yes" },
    navigationFallback: { rewrite: "/index.html", exclude: ["/assets/*"] },
  }));
  write(path.join(root, "index.html"), "SPA");
  write(path.join(root, "tr/index.html"), "TR");
  const server = createReleaseServer(root);
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const get = route => fetch("http://127.0.0.1:" + server.address().port + route);
  for (const route of ["/tr", "/tr/"]) {
    const response = await get(route);
    assert.equal(response.headers.get("X-Preview"), "yes");
    assert.match(response.headers.get("Content-Type"), /text\/html/);
    assert.equal(await response.text(), "TR");
  }
  assert.equal(await (await get("/client-side")).text(), "SPA");
  assert.equal((await get("/assets/missing.js")).status, 404);
  assert.equal((await get("/invalid%")).status, 400);
});
