import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { repository } from "./config.mjs";
import { files, readJson } from "./files.mjs";

export const markerName = "portfolio-deployment.json";
const reserved = new Set(["staticwebapp.config.json", "_headers", "_redirects", markerName]);

export function isPayload(name) {
  return !reserved.has(name) && !name.split("/").some(part => part.startsWith("."));
}

export function sha256(bytes, encoding = "hex") {
  return createHash("sha256").update(bytes).digest(encoding);
}

// Hash final bytes only. DTR emits release.json last, while the digest always
// follows lexical path order, independently of emission / extraction order.
export function inventory(code, revision) {
  const hashes = new Map();
  let size = 0;
  function hash(name) {
    if (!hashes.has(name)) throw new Error(code + " missing file " + name);
    return hashes.get(name);
  }
  return {
    hash,
    add(name, bytes) {
      if (!isPayload(name) || /(^|\/)(?:node_modules|package(?:-lock)?\.json|[^/]+\.map|[^/]+\.env|private-applications\.json)(\/|$)/i.test(name)) {
        throw new Error("Non-public file " + code + "/" + name);
      }
      hashes.set(name, sha256(bytes));
      size += bytes.length;
    },
    marker() {
      const digest = createHash("sha256");
      for (const name of [...hashes.keys()].sort()) digest.update(name + "\0" + hashes.get(name) + "\n");
      return {
        code, repository, sha: revision, path: "/" + code + "/",
        files: hashes.size, bytes: size, sha256: digest.digest("hex"), indexSha256: hash("index.html"),
      };
    },
  };
}

export function matchesMarker(actual, expected) {
  return actual?.repository === repository && /^[a-z]{3}$/.test(actual.code)
    && actual.path === "/" + actual.code + "/" && /^[a-f0-9]{40}$/.test(actual.sha)
    && /^[a-f0-9]{64}$/.test(actual.sha256) && /^[a-f0-9]{64}$/.test(actual.indexSha256)
    && Number.isSafeInteger(actual.files) && actual.files > 0
    && Number.isSafeInteger(actual.bytes) && actual.bytes > 0
    && ["code", "repository", "path", "sha", "files", "bytes", "sha256", "indexSha256"]
      .every(key => actual[key] === expected?.[key]);
}

export function verifyArtifact(directory, code, revision, published) {
  const entries = files(directory);
  const marker = readJson(path.join(directory, markerName));
  const contents = inventory(code, revision);
  for (const name of entries) {
    if (name !== markerName) contents.add(name, readFileSync(path.join(directory, name)));
  }
  const actual = contents.marker();
  if (!matchesMarker(marker, actual) || (published && !matchesMarker(marker, published))) {
    throw new Error("Artifact does not match release for " + code);
  }
  return actual;
}
