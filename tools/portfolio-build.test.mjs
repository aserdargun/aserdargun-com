import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { prepare, cloudflareHeaders } from "../cloudflare/prepare.mjs";
import { legacyApplicationCodes as legacyCodes } from "./application-links.mjs";
import { markerName, sha256, verifyArtifact } from "./portfolio/artifact.mjs";
import { checkLinks } from "./portfolio/check-links.mjs";
import { addAppRoutes, checkBudget, compose } from "./portfolio/compose.mjs";
import { buildCodes, buildPlan, publicCodes, repository, selectCodes } from "./portfolio/config.mjs";
import { files, readJson, write } from "./portfolio/files.mjs";
import { relocate } from "./portfolio/relocate.mjs";
import { entryRedirects, spaCodes, spaEntry } from "./portfolio/routes.mjs";

const repo = fileURLToPath(new URL("../", import.meta.url));
const revision = () => "a".repeat(40);
const read = name => readFileSync(name, "utf8");
const config = () => ({ globalHeaders: { "X-Test": "shared" }, mimeTypes: {}, routes: [] });

function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), "portfolio-test-"));
  t.after(() => rmSync(root, { force: true, recursive: true }));
  const put = (name, body) => write(path.join(root, name), body);
  put("index.html", "<h1>Portal</h1>");
  put("staticwebapp.config.json", JSON.stringify(config()));
  function stage(code, inputs = {}) {
    const source = path.join(root, "apps", code, "dist");
    const destination = path.join(root, ".portfolio-build/apps", code);
    for (const [name, body] of Object.entries({ "index.html": "<p>Lab</p>", ...inputs })) {
      write(path.join(source, name), body);
    }
    const result = relocate({ code, source, destination, appDirectory: path.dirname(source), revision: revision() });
    put(".portfolio-build/settings/" + code + ".json", JSON.stringify(result.settings));
    return { ...result, destination };
  }
  const assemble = (...codes) => compose({ root, revision, codes, commit: "b".repeat(40) });
  return { root, put, stage, assemble };
}

test("running the CLI via a symlink still checks arguments before opening an export", t => {
  const { root } = fixture(t);
  const alias = path.join(root, "alias.mjs");
  symlinkSync(path.join(repo, "tools/portfolio-build.mjs"), alias);
  const result = spawnSync(process.execPath, [alias, "stage", "ctm"], { encoding: "utf8" });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Unknown app ctm/);
});

test("every published build uses a locked package and an existing script or the POL static export", () => {
  const apps = readJson(path.join(repo, "data/living-system.json")).applications;
  assert.deepEqual(publicCodes, apps.map(app => app.code).sort());
  assert.deepEqual(buildCodes, publicCodes.filter(code => code !== "jpa"));
  assert.deepEqual(selectCodes([], legacyCodes), legacyCodes);
  for (const code of legacyCodes) assert.ok(buildCodes.includes(code), code);
  for (const code of buildCodes) {
    const folder = path.join(repo, "apps", code);
    const plan = buildPlan(code);
    assert.equal(plan.env.PORTFOLIO_BUILD, "1", code);
    assert.ok(existsSync(path.join(folder, "package-lock.json")), code);
    if (code === "pol") {
      assert.equal(plan.script, null);
      assert.equal(plan.testBeforeBuild, true);
    } else assert.ok(readJson(path.join(folder, "package.json")).scripts[plan.script], code);
  }
  for (const code of ["bld", "prh", "rsi", "dgm", "dlm", "rlv", "tsf", "aud", "lha", "vla"]) {
    assert.equal(buildPlan(code).testBeforeBuild, true);
    assert.throws(() => selectCodes([code], legacyCodes), /Unknown/);
  }
  assert.equal(buildPlan("gex").output, "azure-artifact/gex");
  assert.equal(buildPlan("usl").env.NEXT_PUBLIC_PORTFOLIO_BASE, "/usl");
  assert.equal(buildPlan("wfm").env.VITE_PORTFOLIO_BASE, "/wfm/");
  assert.equal(buildPlan("gpu").output, "out");
  assert.equal(buildPlan("aos").env.SITE_ORIGIN, "https://aserdargun.com/aos");
  for (const code of ["inf", "nxt", "stk", "ctm", "jpa", "../", ""]) {
    assert.throws(() => selectCodes(["agr", code]), /Unknown/);
  }
  assert.throws(() => selectCodes(["agr", "agr"]), /Duplicate/);
});

test("rebasing preserves API, protocol-relative, external and mounted links and updates inline CSP", t => {
  const { stage } = fixture(t);
  const input = '<script>const x="/assets/app.js"</script><script src="/assets/app.js"></script>' +
    '<a href="/api/archive">api</a><a href="//cdn.test/">cdn</a><a href="/agr/a">a</a>' +
    '<a href="/tr/">b</a>https://gex.aserdargun.com/gex/sm https://dtr.aserdargun.com/?a=1 ' +
    'https://dtr.aserdargun.com.example/ <img src="/a+b.svg">';
  const { destination, marker, settings } = stage("agr", {
    "index.html": input, "assets/app.js": '["/a+b.svg","/aaab.svg"]', "a+b.svg": "<svg/>",
    ".hidden": "ignore", "_headers": "ignore",
    "staticwebapp.config.json": JSON.stringify({ globalHeaders: { "Content-Security-Policy": "script-src 'sha256-old' 'self'" } }),
  });
  const script = 'const x="/agr/assets/app.js"';
  const html = read(path.join(destination, "index.html"));
  for (const value of [script, 'src="/agr/assets/app.js"', 'href="/api/archive"', 'href="//cdn.test/"', 'href="/agr/a"',
    'href="/agr/tr/"', "https://aserdargun.com/gex/sm", "https://aserdargun.com/dtr/?a=1",
    "https://dtr.aserdargun.com.example/", 'src="/agr/a+b.svg"']) assert.ok(html.includes(value), value);
  assert.equal(read(path.join(destination, "assets/app.js")), '["/agr/a+b.svg","/aaab.svg"]');
  assert.equal(settings.headers["Content-Security-Policy"], `script-src 'sha256-${sha256(script, "base64")}' 'self'`);
  assert.equal(marker.files, 3);
  assert.equal(marker.indexSha256, sha256(html));
  assert.deepEqual(verifyArtifact(destination, "agr", revision()), marker);
});

test("path-native labs preserve dynamic asset expressions byte for byte", t => {
  const { stage } = fixture(t);
  for (const code of ["bld", "prh", "rsi", "dgm", "dlm", "rlv", "tsf", "aud", "lha", "vla"]) {
    const script = 'const url = base + "/lesson.webp";';
    const { destination } = stage(code, { "app.js": script, "lesson.webp": "picture" });
    assert.equal(read(path.join(destination, "app.js")), script);
    assert.throws(() => stage(code, { "app.js": "https://gpu.aserdargun.com/" }), /Changed path-native/);
  }
});

test("DTR hashes the final HTML and the asset that sorts after the manifest", t => {
  const { stage } = fixture(t);
  const release = { repository, directory: "apps/dtr", assets: { "index.html": "old", "z.js": "old" } };
  const { destination } = stage("dtr", {
    "index.html": '<script src="/z.js"></script>', "z.js": "/* TR */", "release.json": JSON.stringify(release),
  });
  const expected = { "index.html": sha256('<script src="/dtr/z.js"></script>'), "z.js": sha256("/* TR */") };
  assert.deepEqual(readJson(path.join(destination, "release.json")).assets, expected);
  verifyArtifact(destination, "dtr", revision());
  release.assets["missing.js"] = "old";
  assert.throws(() => stage("dtr", { "release.json": JSON.stringify(release) }), /missing file missing.js/);
});

test("staging refuses non-public files, symlinks and absent entry points", t => {
  const { root, put, stage } = fixture(t);
  for (const [index, file] of ["package.json", "assets/x.js.map", "private-applications.json"].entries()) {
    assert.throws(() => stage(buildCodes[index], { [file]: "bad" }), /Non-public/);
  }
  put("apps/agr/dist/index.html", "not a directory");
  symlinkSync(path.join(root, "index.html"), path.join(root, "apps/agr/dist/linked.html"));
  assert.throws(() => stage("agr"), /Non-regular/);
  assert.throws(() => relocate({ code: "agr", source: path.join(root, "apps/adp") }), /missing entry/);
});

test("every recorded identity field and every asset is checked during assembly", t => {
  const { stage } = fixture(t);
  const { marker, destination } = stage("agr", { "asset.js": "original" });
  const check = () => verifyArtifact(destination, "agr", revision());
  for (const key of Object.keys(marker)) {
    const invalid = typeof marker[key] === "number" ? marker[key] + 1 : "f".repeat(marker[key].length);
    write(path.join(destination, markerName), JSON.stringify({ ...marker, [key]: invalid }));
    assert.throws(check, /does not match/, key);
  }
  write(path.join(destination, markerName), JSON.stringify(marker));
  write(path.join(destination, "asset.js"), "tampered");
  assert.throws(check, /does not match/);
});

test("failed composition keeps the last complete output and a new build discards stale files", async t => {
  const { root, put, stage, assemble } = fixture(t);
  stage("agr");
  const { destination } = stage("cpu");
  put(".site-dist/stale.txt", "stale");
  const result = await assemble("agr", "cpu");
  assert.equal(result.apps, 2);
  assert.equal(result.pages, 3);
  assert.equal(existsSync(path.join(root, ".site-dist/stale.txt")), false);
  put("index.html", "<p>replacement</p>");
  write(path.join(destination, "index.html"), "broken");
  await assert.rejects(assemble("agr", "cpu"), /does not match release for cpu/);
  assert.equal(read(path.join(root, ".site-dist/index.html")), "<h1>Portal</h1>");
  assert.equal(read(path.join(root, ".site-dist/cpu/index.html")), "<p>Lab</p>");
});

test("Cloudflare refuses altered JavaScript even with an intact index", async t => {
  const { root, put, stage, assemble } = fixture(t);
  stage("agr", { "assets/app.js": "original" });
  await assemble("agr");
  prepare(root, ["agr"]);
  put(".site-dist/agr/assets/app.js", "tampered");
  assert.throws(() => prepare(root, ["agr"]), /does not match/);
  assert.equal(read(path.join(root, ".portfolio-build/cloudflare/agr/assets/app.js")), "original");
});

test("mounted local references resolve against real files, language routes and the archive API", t => {
  const { root, put } = fixture(t);
  put("usl/index.html", '<script src="/usl/_next/main.js?v=1"></script><img src="./a%20b.png">' +
    '<a href="/ctx/tr/lesson#one">x</a><a href="/api/archive">api</a><a href="https://example.org">external</a>');
  put("usl/_next/main.js", "ok");
  put("usl/a b.png", "ok");
  put("ctx/index.html", "ok");
  assert.deepEqual(checkLinks(root, files(root)), { pages: 3, references: 4, targets: 4 });
  put("index.html", '<img src="/ctx/tr/missing.svg">');
  assert.throws(() => checkLinks(root, files(root)), /index.html -> \/ctx\/tr\/missing.svg/);
});

test("link checks decode HTML entities once and ignore template-only destinations", t => {
  const { root, put } = fixture(t);
  put("index.html", '<img src="/a&amp;amp;b.svg"><template><img src="/missing.svg"></template>');
  put("a&amp;b.svg", "<svg/>");
  assert.deepEqual(checkLinks(root, files(root)), { pages: 1, references: 1, targets: 1 });
});

test("shared SPA routes preserve missing assets and avoid language-prefix collisions", () => {
  for (const code of spaCodes) {
    const base = "/" + code + "/";
    const settings = config();
    addAppRoutes(settings, code, { headers: { "X-Test": "shared", "X-App": code }, mimeTypes: {} });
    for (const locale of ["en", "tr"]) {
      assert.equal(spaEntry(base + locale + "/lesson"), base);
      assert.equal(spaEntry(base + locale + "/missing.css"), null);
      assert.equal(spaEntry(base + locale + "other"), null);
      assert.equal(settings.routes.find(r => r.route === base + locale + "*").rewrite, base + "index.html");
    }
    assert.equal(settings.routes.find(r => r.redirect)?.redirect, entryRedirects[base]);
    assert.deepEqual(settings.routes.at(-1).headers, { "X-App": code });
  }
  assert.equal(spaEntry("/aos/tr/lesson"), null);
});

test("only redundant local font and connection rules inherit a matching default", () => {
  const csp = "Content-Security-Policy";
  function policy(value) {
    const site = config();
    addAppRoutes(site, "bld", { headers: { [csp]: value }, mimeTypes: {} });
    return site.routes[0].headers[csp];
  }
  assert.equal(policy("default-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; script-src 'self'"),
    "default-src 'self';base-uri 'none';script-src 'self'");
  for (const value of [
    "default-src 'none';font-src 'self';connect-src 'self'",
    "font-src 'self';connect-src 'self'",
    "default-src 'self';font-src 'self' data:;connect-src 'self' https://example.org",
    "default-src 'self';connect-src 'self';connect-src 'none'",
    "default-src 'self';font-src 'self',default-src 'none'",
  ]) assert.equal(policy(value), value);
});

test("deployment budgets fail at their documented boundaries", () => {
  const limits = { total: 249_999_999, files: 15_000, configBytes: 20_000 };
  checkBudget(limits);
  for (const key of Object.keys(limits)) assert.throws(() => checkBudget({ ...limits, [key]: limits[key] + 1 }), /budget/);
  assert.throws(() => cloudflareHeaders({ ...config(), globalHeaders: { "X-Test": "x".repeat(2000) } }), /too long/);
});
