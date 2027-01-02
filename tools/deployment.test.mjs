import assert from "node:assert/strict";
import { readdir, readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import test from "node:test";
import { buildPublicSite, publicFiles } from "./public-files.mjs";
import { portfolioGraph } from "./portfolio-graph.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const workflowsDirectory = path.join(root, ".github/workflows");
const targetWorkflowPath = path.join(
  workflowsDirectory,
  "azure-static-web-apps-red-tree-06630f303.yml",
);

function setting(source, name) {
  const match = source.match(new RegExp(`^\\s*${name}:\\s*["']?([^"'#\\r\\n]+)`, "m"));
  return match?.[1].trim();
}

const targetWorkflow = await readFile(targetWorkflowPath, "utf8");
const staticConfig = JSON.parse(
  await readFile(path.join(root, "staticwebapp.config.json"), "utf8"),
);

test("Azure deployment root contains every public route and shared asset", async () => {
  await buildPublicSite(root);
  const appLocation = setting(targetWorkflow, "app_location");
  assert.ok(appLocation, "Azure upload job must define app_location");

  const relativeAppLocation = appLocation.startsWith("/")
    ? `.${appLocation}`
    : appLocation;
  const deploymentRoot = path.resolve(root, relativeAppLocation);
  const requiredPaths = [
    "index.html",
    "tr/index.html",
    "styles.css",
    "home.css",
    "mind-map.css",
    "mind-map.js",
    "images/profile/learning-mind.webp",
    "scripts.js",
    "staticwebapp.config.json",
    "fonts/inter-var-latin.woff2",
    "fonts/inter-var-latin-ext.woff2",
    "images/og-ascii.jpg",
    "images/og-ascii-tr.jpg",
    "images/career/08-ai-engineer.webp",
    "images/career/08-ai-engineer.png",
    "icons/favicon.svg",
    "now/index.html",
    "tr/now/index.html",
    "memory/index.html",
    "tr/memory/index.html",
    "portfolio.json",
    "llms.txt",
    "about/index.html",
    "tr/about/index.html",
    "journey/index.html",
    "tr/journey/index.html",
    "applications/index.html",
    "tr/applications/index.html",
  ];
  const missingPaths = [];

  for (const requiredPath of requiredPaths) {
    try {
      await stat(path.join(deploymentRoot, requiredPath));
    } catch {
      missingPaths.push(requiredPath);
    }
  }

  assert.deepEqual(
    missingPaths,
    [],
    `app_location ${JSON.stringify(appLocation)} excludes required deployed paths`,
  );
});

test("Azure bypasses build discovery for the dependency-free static site", () => {
  assert.equal(
    setting(targetWorkflow, "skip_app_build"),
    "true",
    "Azure must upload the static files without invoking Oryx",
  );
  assert.match(
    targetWorkflow,
    /^\s*output_location:\s*["']{2}\s*(?:#.*)?$/m,
    "prebuilt static upload must leave output_location empty",
  );
});

test("production deployment validates the exact checkout before upload", () => {
  assert.match(targetWorkflow, /^\s*workflow_dispatch:\s*$/m);
  assert.match(targetWorkflow, /^permissions:\s*\r?\n\s+contents:\s*read\s*$/m);
  assert.match(
    targetWorkflow,
    /^concurrency:\s*\r?\n\s+group:\s*deploy-swa-aserdargun-com\s*\r?\n\s+cancel-in-progress:\s*false\s*$/m,
  );
  assert.match(
    targetWorkflow,
    /actions\/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1\b/,
  );
  assert.match(
    targetWorkflow,
    /actions\/setup-node@820762786026740c76f36085b0efc47a31fe5020\b/,
  );
  assert.match(targetWorkflow, /run:\s*npm ci\b/);
  assert.match(targetWorkflow, /run:\s*npm test\b/);
  assert.match(targetWorkflow, /run:\s*npm run test:server\b/);
  assert.match(targetWorkflow, /run:\s*npm run build:site\b/);
  assert.match(
    targetWorkflow,
    /Azure\/static-web-apps-deploy@4d27395796ac319302594769cfe812bd207490b1\b/,
  );
  assert.doesNotMatch(
    targetWorkflow,
    /uses:\s*(?:actions\/(?:checkout|setup-node)|Azure\/static-web-apps-deploy)@v\d+\b/,
    "production actions must use immutable commit SHAs",
  );
});

test("Azure serves a self-canonical English homepage directly at root", async () => {
  const rootHomepage = await readFile(path.join(root, "index.html"), "utf8");

  assert.equal(
    staticConfig.routes?.some(({ route }) => route === "/"),
    false,
    "root must use its own index.html instead of rewriting another canonical URL",
  );
  assert.match(rootHomepage, /<html lang="en" data-locale="en">/);
  assert.match(
    rootHomepage,
    /<link rel="canonical" href="https:\/\/aserdargun\.com\/">/,
  );
  assert.doesNotMatch(rootHomepage, /window\.location\.replace/);
});

test("Azure permanently redirects the retired /en/ duplicate to root", () => {
  const redirectRules = new Map(
    (staticConfig.routes ?? [])
      .filter((rule) => rule.statusCode === 301)
      .map((rule) => [rule.route, rule.redirect]),
  );

  assert.equal(redirectRules.get("/en"), "/", "/en must 301 to /");
  assert.equal(redirectRules.get("/en/*"), "/", "/en/* must 301 to /");
});

test("Azure caches static assets without long-caching HTML", () => {
  const routeMap = new Map(
    (staticConfig.routes ?? []).map((rule) => [rule.route, rule]),
  );

  assert.equal(
    routeMap.get("/styles.css")?.headers?.["Cache-Control"],
    "public, max-age=31536000, immutable",
  );
  assert.equal(
    routeMap.get("/scripts.js")?.headers?.["Cache-Control"],
    "public, max-age=31536000, immutable",
  );
  assert.equal(
    routeMap.get("/fonts/*")?.headers?.["Cache-Control"],
    "public, max-age=31536000, immutable",
  );
  assert.equal(
    routeMap.get("/images/*")?.headers?.["Cache-Control"],
    "public, max-age=604800",
  );
  assert.equal(
    routeMap.get("/icons/*")?.headers?.["Cache-Control"],
    "public, max-age=604800",
  );
  assert.equal(routeMap.get("/")?.headers, undefined);
});

test("Azure serves AVIF portraits with the browser image MIME type", () => {
  assert.equal(staticConfig.mimeTypes?.[".avif"], "image/avif");
});

test("all published apps use a single Azure deployment", async () => {
  const apps = (await readdir(path.join(root, "apps"))).filter(code => /^[a-z]{3}$/.test(code));
  for (const code of ["inf", "nxt", "stk"]) assert.ok(!apps.includes(code));
  for (const code of ["aos", "dtr", "jpa", "bld", "prh", "rsi", "dgm", "dlm", "rlv", "tsf", "aud", "lha", "vla"]) assert.ok(apps.includes(code));
  const deployers = [];
  for (const file of await readdir(workflowsDirectory)) {
    const source = await readFile(path.join(workflowsDirectory, file), "utf8");
    if (file === "legacy-addresses.yml") {
      assert.equal(setting(source, "app_location"), "legacy-output");
      assert.match(source, /node tools\/legacy-redirect\.mjs/);
      assert.doesNotMatch(source, /RED_TREE|^  push:|pull_request/m);
      assert.ok(source.includes("AZURE_STATIC_WEB_APPS_API_TOKEN_SWA_{0}_ASERDARGUN_COM"));
    } else if (source.includes("Azure/static-web-apps-deploy@")) deployers.push(file);
  }
  assert.deepEqual(deployers, [path.basename(targetWorkflowPath)]);
  const batches = [...targetWorkflow.matchAll(/^          - '([a-z ]+)'$/gm)].flatMap(m => m[1].split(" "));
  assert.deepEqual(batches.sort(), apps.filter(c => !["ctm", "jpa"].includes(c)).sort());
  assert.ok(targetWorkflow.includes("node tools/portfolio-build.mjs compose"));
  assert.equal(setting(targetWorkflow, "api_location"), "apps/agr/api");
  assert.ok(targetWorkflow.includes("github.ref == 'refs/heads/main' && github.event_name != 'pull_request'"));
});

test("lesson, experiment and return destinations keep their app on a shared origin", async () => {
  for (const app of ["adp", "arl", "dcl", "tfl", "gex"]) {
    const file = path.join(root, "apps", app, "src", "ils", "learning-graph.json");
    const original = JSON.parse(await readFile(file, "utf8"));
    const graph = portfolioGraph(original);
    assert.deepEqual(portfolioGraph(graph), graph);
    for (const { appId, canonicalUrl, routes } of graph.applications) {
      assert.equal(canonicalUrl, "https://aserdargun.com/" + appId + "/");
      for (const route of routes) {
        const url = new URL(route, canonicalUrl);
        assert.equal(url.pathname.split("/")[1], appId);
        assert.ok(!url.pathname.startsWith("/gex/gex/"));
      }
    }
    for (const key of ["placements", "lessons", "experiments"]) {
      graph[key].forEach(({ appId, route }, index) => {
        if (!route) return;
        const target = graph.applications.find(a => a.appId === appId);
        assert.ok(target.routes.includes(route));
        const link = new URL(route, target.canonicalUrl);
        assert.equal(link.search, new URL(original[key][index].route, target.canonicalUrl).search);
      });
    }
  }
});
