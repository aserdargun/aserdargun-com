// The source of a release pin is the last commit touching that application.
// JPA is the exception. Its published files come from the pinned snapshot.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { buildCodes, publicCodes, repository } from "./config.mjs";
import { readJson } from "./files.mjs";
import { sha256 } from "./artifact.mjs";

export const catalogPages = [
  ["/portfolio.json", "portfolio.json"],
  ["/applications/", "applications/index.html"],
  ["/tr/applications/", "tr/applications/index.html"],
];

export function sourceRevision(root, code) {
  const sha = execFileSync("git", ["log", "-1", "--format=%H", "HEAD", "--", "apps/" + code],
    { cwd: root, encoding: "utf8" }).trim();
  if (!/^[a-f0-9]{40}$/.test(sha)) throw new Error("Missing application history for " + code);
  return sha;
}

export function sourcePins(root) {
  const shallow = execFileSync("git", ["rev-parse", "--is-shallow-repository"],
    { cwd: root, encoding: "utf8" }).trim();
  if (shallow !== "false") throw new Error("Catalog updates require full Git history");
  const jpa = readJson(join(root, "jpa/release.json"));
  if (jpa.application !== "JPA" || jpa.repository !== repository ||
      sha256(readFileSync(join(root, "jpa/index.html"))) !== jpa.files?.["index.html"]?.sha256) {
    throw new Error("Invalid JPA snapshot");
  }
  return releasePins(buildCodes.map(code => ({code, sha: sourceRevision(root, code)})), jpa.commit);
}

function exactCodes(records, codes) {
  if (!Array.isArray(records) || !isDeepStrictEqual(records.map(row => row.code).sort(), codes)) {
    throw new Error("Expected every public application exactly once");
  }
}

export function releasePins(apps, jpa) {
  exactCodes(apps, buildCodes);
  const pins = new Map(apps.map(({ code, sha }) => [code, sha]));
  pins.set("jpa", jpa);
  for (const [code, sha] of pins) {
    if (typeof sha !== "string" || !/^[0-9a-f]{40}$/.test(sha)) throw new Error("Invalid revision for " + code);
  }
  return pins;
}

export function reconcile(applications, pins, day) {
  exactCodes(applications, publicCodes);
  const changed = [];
  for (const app of applications) {
    const sha = pins.get(app.code);
    if (app.releaseSha === sha && app.lastReleased) continue;
    // A source change says nothing about research freshness or a scope review.
    changed.push(app.code);
    app.releaseSha = sha;
    app.lastReleased = day;
  }
  return changed;
}

export function checkCatalog(applications, pins) {
  exactCodes(applications, publicCodes);
  for (const { code, releaseSha, lastReleased } of applications) {
    if (releaseSha !== pins.get(code) || !lastReleased) {
      throw new Error(code + " release mismatch: catalog " + releaseSha + ", package " + pins.get(code));
    }
  }
}

export function checkPackage(folder, release) {
  const pins = releasePins(release.apps, readJson(join(folder, "jpa/release.json")).commit);
  const { applications } = readJson(join(folder, "portfolio.json"));
  checkCatalog(applications, pins);
  for (const [,file] of catalogPages.slice(1)) {
    const html = readFileSync(join(folder, file), "utf8");
    const rows = [...html.matchAll(/<tr [^>]*data-app-code="([^"]+)"[^>]*>([\s\S]*?)<\/tr>/g)]
      .map(([,code, body]) => ({code, body}));
    exactCodes(rows, publicCodes);
    for (const {code, releaseSha, lastReleased} of applications) {
      const expected = '<time datetime="' + lastReleased + '">' + lastReleased + '</time><code>' + releaseSha.slice(0,8) + '</code>';
      if (!rows.find(row => row.code === code).body.includes(expected)) {
        throw new Error(file + " has an incorrect release for " + code);
      }
    }
  }
  return pins;
}
