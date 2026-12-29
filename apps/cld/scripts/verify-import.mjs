// Migration recovery for the original CLD release, 2b21b7de. No catalog
// values or verification dates are renewed. Reject any changed or extra byte,
// including untracked files, before the deployment marker is added.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const original = {
  "apple-touch-icon.png": "8a93c0a62658587ef00f620a82fd1a0d58695717e267bdedc9f8b1a57ae74da4",
  "assets/index-CFcYcGXu.js": "0a88f6ead6c2066fff00a5ff0bce359eb448d5d8cd09e56d37af3edd4342d99e",
  "assets/index-DHT-hgPb.css": "67145e37c9f39fe0145f0de1a0a6672c9fbb96d0716b980aa6858e6c3f587c71",
  "favicon-32.png": "68bb27b975c1f9cbc479d8a63a275c4d62fd5343c0a6035580cbefcdd145a932",
  "favicon.svg": "7dad47c85b720a3f0a5a5065c9f5962a794a1ad4515b0b6abdf94322d2874f8c",
  "index.html": "428d0b9759827e4b296a5f2849aedff909ce04da94289dfb1154eac566cfcafb",
  "staticwebapp.config.json": "adfad9ddb1ad887393c2faddcb7b22ad88c48dfd352b98120a07ba1519faacbf"
};
const files = {};
for (const file of readdirSync("dist", { recursive: true }).sort()) {
  const path = join("dist", file);
  const info = lstatSync(path);
  if (info.isDirectory()) continue;
  assert.ok(info.isFile(), file);
  files[file] = createHash("sha256").update(readFileSync(path)).digest("hex");
}
assert.deepEqual(files, original, "Migration requires the exact previously deployed static files");
console.log("Original static files verified. Catalog is historical. Pricing and FX freshness were not renewed.");
