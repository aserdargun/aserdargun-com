// No credentials are needed to compare a public deployment with the build.
import { isDeepStrictEqual } from "node:util";
import { setTimeout as delay } from "node:timers/promises";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { readPortfolio, readApplicationRelease } from "../tools/portal-release.mjs";
import { sha256 } from "../tools/portfolio/artifact.mjs";
import { buildCodes, publicCodes, repository, site } from "../tools/portfolio/config.mjs";
import { isMain, readJson } from "../tools/portfolio/files.mjs";
import { largeAsset } from "../tools/portfolio/routes.mjs";

export const mirror = "https://aserdargun-com.aserdargun.workers.dev";

export function requireRelease(release, commit, runId) {
  if (!/^[0-9a-f]{40}$/.test(commit) || !/^\d+$/.test(runId)
      || release.repository !== repository || release.commit !== commit || release.runId !== runId
      || !isDeepStrictEqual(release.apps.map(app => app.code).sort(), buildCodes)) {
    throw new Error("Deployment package is not from this production run");
  }
}

export function forOrigin(origin, request = fetch) {
  return async (url, options) => {
    const { origin: base, pathname, search } = new URL(url);
    if (base !== site) throw new Error("Unexpected verification URL");
    const response = await request(origin + pathname + search, options);
    if (new URL(response.url).origin !== origin) throw new Error("Unexpected cross-host redirect");
    return response;
  };
}

async function checkFile(request, route, file) {
  const res = await request(site + route, {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(45000),
  });
  if (res.status !== 200 || sha256(Buffer.from(await res.arrayBuffer())) !== sha256(readFileSync(file))) {
    throw new Error("Different live bytes at " + route);
  }
}

// A schedule with no new data still repairs a missed mirror deployment.
export async function checkCurrent(commit, request = fetch) {
  const [primary, copy] = await Promise.all([site, mirror].map(async origin => {
    const get = forOrigin(origin, request);
    const release = await readPortfolio(get, null);
    requireRelease(release, commit, release.runId);
    await checkFile(get, "/weekly-data.json", "weekly-data.json");
    return release;
  }));
  if (!isDeepStrictEqual(primary, copy)) throw new Error("Production deployments have diverged");
}

export async function retry(operation, attempts, pause = delay) {
  for (let i = 1; ; i++) {
    try { return await operation(); }
    catch (error) {
      if (i >= attempts) throw error;
      await pause(Math.min(10000, 2000 * i));
    }
  }
}

export async function verify(target, commit, runId, folder = ".site-dist") {
  if (target !== "azure" && target !== "cloudflare") throw new Error("Invalid deployment target");
  const expected = readJson(join(folder, "portfolio-release.json"));
  requireRelease(expected, commit, runId);
  const origin = target === "azure" ? site : mirror;
  const request = forOrigin(origin);
  const checkManifest = async get => {
    if (!isDeepStrictEqual(await readPortfolio(get, null), expected)) {
      throw new Error("The live release does not match this production run");
    }
  };
  await retry(() => checkManifest(request), 12);
  const checks = publicCodes.map(code => async () => {
    const app = await readApplicationRelease(code, expected, request);
    if (code === "jpa" && app.sha !== readJson(join(folder, "jpa/release.json")).commit) {
      throw new Error("JEPA snapshot changed");
    }
  });
  for (const [route, file] of [
    ["/", "index.html"], ["/tr/", "tr/index.html"], ["/weekly-data.json", "weekly-data.json"],
    ["/jpa/release.json", "jpa/release.json"], [largeAsset, largeAsset.slice(1)],
  ]) checks.push(() => checkFile(request, route, join(folder, file)));
  checks.push(async () => {
    const res = await request(site + "/api/archive?limit=1", {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(25000),
    });
    if (res.status !== 200 || !Array.isArray((await res.json()).records)) {
      throw new Error("Archive read check failed");
    }
  });
  const count = checks.length;
  await Promise.all(Array.from({length: 5}, async () => {
    while (checks.length) await retry(checks.shift(), 4);
  }));
  await checkManifest(request);
  if (target === "cloudflare") await checkManifest(forOrigin(site));
  console.log(origin, commit, "run", runId, publicCodes.length, "apps,", count, "checks passed");
}

if (isMain(import.meta)) {
  const [target, sha] = process.argv.slice(2);
  if (target === "current") await checkCurrent(sha);
  else await verify(target, process.env.GITHUB_SHA, process.env.GITHUB_RUN_ID);
}
