// The portal serves JEPA Lab from a pinned snapshot. A successful CI run in
// the source validation workflow alone gives no evidence of publication.
import { createHash } from "node:crypto";

export async function readJpaRelease(request = fetch) {
  const address = "https://aserdargun.com/jpa/";
  const get = async (path) => {
    const result = await request(address + path, {
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000),
    });
    if (result.status !== 200) throw new Error(`JPA ${path} responded ${result.status}`);
    return result;
  };
  const [response, page] = await Promise.all([get("release.json"), get("")]);
  const marker = await response.json();
  const digest = createHash("sha256").update(Buffer.from(await page.arrayBuffer())).digest("hex");
  if (marker.application !== "JPA" || marker.repository !== "aserdargun/aserdargun-com"
      || !/^[a-f0-9]{40}$/.test(marker.commit) || digest !== marker.files?.["index.html"]?.sha256) {
    throw new Error("JPA live index and release manifest do not match");
  }
  return { sha: marker.commit, url: address + "release.json" };
}

const site = "https://aserdargun.com";
const repository = "aserdargun/aserdargun-com";

export async function readPortfolio(request = fetch, token = process.env.GH_TOKEN) {
  const result = await request(site + "/portfolio-release.json", {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(20000),
  });
  if (result.status !== 200) throw Error("Cannot read portal deployment");
  const release = await result.json();
  if (release.repository !== repository || !/^[a-f0-9]{40}$/.test(release.commit) ||
      !/^[0-9]+$/.test(release.runId) || !Array.isArray(release.apps)) throw Error("Invalid portal deployment");
  if (token) {
    const run = await request("https://api.github.com/repos/" + repository + "/actions/runs/" + release.runId, {
      headers: { Authorization: "Bearer " + token }, redirect: "error", signal: AbortSignal.timeout(20000),
    }).then(r => r.json());
    if (run.head_sha !== release.commit || run.conclusion !== "success" || run.head_branch !== "main" ||
        run.path !== ".github/workflows/azure-static-web-apps-red-tree-06630f303.yml") {
      throw Error("Portal run and live release do not match");
    }
  }
  return release;
}

export async function readApplicationRelease(code, release, request = fetch) {
  if (code === "jpa") return readJpaRelease(request);
  const expected = release.apps.filter(app => app.code === code);
  if (!/^[a-z]{3}$/.test(code) || expected.length !== 1) throw Error("Unknown or duplicate application");
  const path = "/" + code + "/";
  const url = site + path + "portfolio-deployment.json";
  const get = async address => {
    const r = await request(address, { cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (r.status !== 200) throw Error(code + " returned HTTP " + r.status);
    return r;
  };
  const [marker, page] = await Promise.all([
    get(url).then(r => r.json()), get(site + path + "index.html").then(r => r.arrayBuffer()),
  ]);
  const indexHash = createHash("sha256").update(Buffer.from(page)).digest("hex");
  if (marker.repository !== repository || marker.code !== code || marker.path !== path ||
      !/^[a-f0-9]{40}$/.test(marker.sha) || !/^[a-f0-9]{64}$/.test(marker.sha256) ||
      marker.indexSha256 !== indexHash || ["sha", "sha256", "indexSha256", "path", "repository"]
        .some(key => marker[key] !== expected[0][key])) {
    throw Error(code + " does not match the portal release");
  }
  return { sha: marker.sha, url };
}
