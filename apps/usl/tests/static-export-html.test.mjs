import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

async function readExportedPage(path) {
  return readFile(new URL(`out/${path}/index.html`, root), "utf8");
}

test("uses the site name as the browser title on every exported page type", async () => {
  const pages = await Promise.all([
    readExportedPage("en"),
    readExportedPage("tr"),
    readExportedPage("en/labs"),
    readExportedPage("tr/learn/models"),
  ]);

  for (const html of pages) {
    assert.match(html, /<title>USL - [^<]+<\/title>/);
  }
});

test("publishes canonical and source links for the usl deployment contract", async () => {
  const pages = await Promise.all([
    readExportedPage("en"),
    readExportedPage("tr"),
  ]);

  for (const html of pages) {
    assert.match(html, /https:\/\/usl\.aserdargun\.com/);
    assert.doesNotMatch(html, /https:\/\/unsloth\.aserdargun\.com/);
    assert.match(html, /https:\/\/github\.com\/aserdargun\/aserdargun-com\/tree\/main\/apps\/usl/);
  }
});

test("publishes the current sitemap verification date", async () => {
  const sitemap = await readFile(new URL("out/sitemap.xml", root), "utf8");
  assert.match(sitemap, /2026-09-21/);
  assert.doesNotMatch(sitemap, /2026-08-10/);
});

test("every exported internal link resolves to an artifact", async () => {
  const { readdir, stat } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const exportRoot = fileURLToPath(new URL("out/", root));
  const files = await readdir(exportRoot, { recursive: true });
  const targets = new Set();
  for (const file of files.filter((name) => name.endsWith(".html"))) {
    const html = await readFile(join(exportRoot, file), "utf8");
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)[^"]*"/g)) {
      if (!href.startsWith("//")) targets.add(href);
    }
  }
  assert.ok(targets.size > 30);
  for (const target of targets) {
    const path = join(exportRoot, decodeURIComponent(target));
    const item = await stat(path).catch(() => null);
    assert.ok(item, `Missing internal link target: ${target}`);
    if (item.isDirectory()) await readFile(join(path, "index.html"));
  }
});

test("both languages expose portfolio learning links and stable lab IDs", async () => {
  for (const locale of ["tr", "en"]) {
    const dashboard = await readExportedPage(locale);
    for (const code of ["aia", "adp", "llm", "evl", "lcl"]) {
      assert.ok(dashboard.includes(`href="https://${code}.aserdargun.com/"`));
    }
    for (const [surface, prefix, count] of [["labs", "lab-", 8], ["visualize", "viz-", 4]]) {
      const html = await readExportedPage(`${locale}/${surface}`);
      const ids = [...html.matchAll(new RegExp(`data-content-id="(${prefix}[^"]+)"`, "g"))].map((match) => match[1]);
      assert.equal(new Set(ids).size, count);
    }
    const evidence = await readExportedPage(`${locale}/evidence`);
    assert.ok(evidence.includes("2026-08-08"));
    for (const paper of ["2106.09685", "2305.14314", "1706.03762", "2402.03300"]) assert.ok(evidence.includes(`href="https://arxiv.org/abs/${paper}"`));
  }
});
