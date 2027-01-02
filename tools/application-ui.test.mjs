import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { switchUrl } from "../app-nav.js";
import { directory, icon, symbols } from "./application-ui.mjs";
import { publicCodes } from "./portfolio/config.mjs";
import { mountNavigation } from "./portfolio/interface.mjs";
import { prepareJpa } from "./portfolio/compose.mjs";
import { sha256 } from "./portfolio/artifact.mjs";
import { readJson } from "./portfolio/files.mjs";
import { isPublicFile } from "./public-files.mjs";

const { applications } = readJson("data/living-system.json");
const read = path => readFileSync(path, "utf8");

test("the directory, glyphs and home-screen icons cover exactly the public catalog", () => {
  assert.equal(read("app-directory.js"), directory(applications));
  assert.deepEqual(Object.keys(symbols).sort(), publicCodes);
  assert.equal(new Set(Object.values(symbols)).size, publicCodes.length);
  for (const code of publicCodes) {
    const base = "icons/apps/" + code;
    assert.equal(read(base + ".svg"), icon(code));
    const png = readFileSync(base + ".png");
    assert.equal(png.toString("ascii", 1, 4), "PNG");
    assert.equal(png.readUInt32BE(16), 180);
    assert.equal(png.readUInt32BE(20), 180);
    for (const extension of [".svg", ".png"]) assert.ok(isPublicFile(base + extension));
  }
  for (const asset of ["app-directory.js", "app-nav.js", "app-nav.css", "app-surface.css"]) {
    assert.ok(isPublicFile(asset));
  }
  assert.throws(() => mountNavigation("ctm", "<head></head>"), /Unknown application/);
});

test("navigation icons have intrinsic sizes even before the shadow stylesheet loads", () => {
  const icons = read("app-nav.js").match(/<svg\b[^>]*>/g);
  assert.ok(icons?.length);
  for (const svg of icons) {
    assert.match(svg, /\bwidth="(?:20|22)"/);
    assert.match(svg, /\bheight="(?:20|22)"/);
  }
});

test("changing language preserves lesson routes, selections and fragments", () => {
  for (const [code, en, tr] of [
    ["aud", "/aud/?lang=en&step=blind", "/aud/?lang=tr&step=blind"],
    ["tsf", "/tsf/?lang=en&seed=45&scenario=mismatch", "/tsf/?lang=tr&seed=45&scenario=mismatch"],
    ["rlv", "/rlv/?lang=en#policy", "/rlv/?lang=tr#policy"],
    ["dlm", "/dlm/?lang=en#scores", "/dlm/?lang=tr#scores"],
    ["dgm", "/dgm/?lang=en#archive", "/dgm/?lang=tr#archive"],
    ["vla", "/vla/?lang=en#camera", "/vla/?lang=tr#camera"],
    ["lha", "/lha/?lang=en#log", "/lha/?lang=tr#log"],
    ["bld", "/bld/?lang=en#ownership", "/bld/?lang=tr#ownership"],
    ["pol", "/pol/?lang=en#/compare?langs=rust,c", "/pol/?lang=tr#/compare?langs=rust,c"],
    ["gex", "/gex/sm?lane=3&lang=en#warp", "/gex/sm?lane=3&lang=tr#warp"],
    ["eng", "/eng/#curriculum", "/eng/tr/#curriculum"],
    ["itl", "/itl/experiment-fabric/demo/", "/itl/tr/experiment-fabric/demo/"],
    ["gpu", "/gpu/en/#roadmap", "/gpu/?lang=tr#roadmap"],
    ["llm", "/llm/en/learn?q=context", "/llm/tr/learn?q=context"],
  ]) {
    for (const current of [en, tr]) {
      const url = "https://aserdargun.com" + current;
      assert.equal(switchUrl(code, "tr", url), tr);
      assert.equal(switchUrl(code, "en", url), en);
    }
  }
});

test("navigation replaces old icons once and preserves inline application data", () => {
  const payload = '<script>window.values = ["ç", "İ"]</script>';
  const html = '<head><link href="old.svg" rel="icon">' + payload + '</head><body>Test</body>';
  const mounted = mountNavigation("eng", html);
  assert.equal(mountNavigation("eng", mounted), mounted);
  assert.equal(mounted.includes("old.svg"), false);
  assert.ok(mounted.includes(payload));
  assert.ok(mounted.includes('src="/app-nav.js" data-application="eng"'));
  assert.ok(mounted.includes('href="/icons/apps/eng.png"'));
});

test("only a verified JPA snapshot gets the shared navigation in the composed export", t => {
  const root = mkdtempSync(join(tmpdir(), "jpa-navigation-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const page = join(root, "jpa/index.html");
  const marker = join(root, "jpa/release.json");
  cpSync("jpa", join(root, "jpa"), { recursive: true });
  const original = readJson(marker);
  prepareJpa(root);
  const result = readJson(marker);
  assert.equal(result.commit, original.commit);
  assert.ok(read(page).includes('data-application="jpa"'));
  const bytes = readFileSync(page);
  assert.deepEqual(result.files["index.html"], { bytes: bytes.length, sha256: sha256(bytes) });
  writeFileSync(page, "unverified");
  assert.throws(() => prepareJpa(root), /pinned release/);
});

test("alternate edition links preserve publication paths and POL uses explicit languages", () => {
  for (const [code, route, tr, en] of [
    ["itl", "tr/experiment-fabric/demo/", "tr/experiment-fabric/demo/", "experiment-fabric/demo/"],
    ["itl", "about/", "tr/about/", "about/"],
    ["eng", "tr/", "tr/", ""],
    ["pol", "", "?lang=tr", "?lang=en"],
  ]) {
    const base = "https://aserdargun.com/" + code + "/";
    const page = mountNavigation(code, '<head><link rel="canonical" href="' + base + route + '"></head>');
    assert.ok(page.includes('hreflang="tr" href="' + base + tr + '"'));
    assert.ok(page.includes('hreflang="en" href="' + base + en + '"'));
  }
});
