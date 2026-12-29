// Keep the accepted engineering inputs intact. The historical writer hashes
// every prebuilt asset and records its original repository in release.json.
// Bind the final envelope to the monorepo without changing the hashed assets.
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
const file = new URL("../dist/release.json", import.meta.url);
const release = JSON.parse(await readFile(file, "utf8"));
assert.equal(release.repository, "aserdargun/cpu-aserdargun-com");
assert.equal(release.commit, process.env.GITHUB_SHA);
assert.ok(release.files["portfolio-deployment.json"]);
release.repository = "aserdargun/aserdargun-com";
await writeFile(file, JSON.stringify(release, null, 2) + "\n");
