import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  renderApplicationMap,
} from "./render-living-system.mjs";
import { renderLearningDiagram, learningDiagramLayout } from "./learning-diagram.mjs";
import { applicationHierarchy } from "./application-hierarchy.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const today = new Date();

async function readData() {
  return JSON.parse(await readFile(path.join(rootDir, "data", "living-system.json"), "utf8"));
}

test("POL is one public canonical record parented under gpu with truthful metadata", async () => {
  const data = await readData();
  const polRecords = data.applications.filter((app) => app.code === "pol");
  assert.equal(polRecords.length, 1, "exactly one POL canonical entry must exist");
  const pol = polRecords[0];
  assert.equal(pol.parentApp, "gpu", "POL must be parented under gpu");
  assert.equal(pol.kind, "tool", "POL must remain a tool, not a private system");
  assert.equal(pol.systemRole, "core-learning", "POL must declare core-learning system role");
  assert.equal(pol.portfolioLayer, "foundation", "POL must belong to the foundation layer");
  assert.deepEqual(pol.languages, ["tr", "en"], "POL must provide both languages");
  assert.equal(pol.visibility, "public");
  assert.equal(pol.repository, "https://github.com/aserdargun/aserdargun-com/tree/main/apps/pol");
  assert.equal(pol.address, "https://aserdargun.com/pol/");
  const registry = JSON.parse(await readFile(path.join(rootDir, "portfolio.json"), "utf8"));
  const record = registry.applications.find(app => app.code === pol.code);
  assert.equal(record.lastVerified, pol.lastVerified);
  assert.equal(record.lastReleased, pol.lastReleased);
  assert.equal(record.releaseSha, pol.releaseSha);
  assert.equal(pol.researchCutoff, undefined, "a deployment is not a research cutoff");
});

test("POL localized titles and summaries describe the bilingual corpus", async () => {
  const data = await readData();
  const pol = data.applications.find((app) => app.code === "pol");
  assert.ok(pol.title.en.length > 0 && pol.title.tr.length > 0, "POL title must be localized");
  assert.ok(pol.summary.en.length > 0 && pol.summary.tr.length > 0, "POL summary must be localized");
  assert.match(pol.title.en, /POL/i, "POL English title must include the code");
  assert.match(pol.summary.en, /13 tasks across 16 programming languages/);
  assert.match(pol.summary.tr, /13 görevi 16 programlama dilinde/);
  for (const text of Object.values(pol.summary)) {
    assert.ok(text.includes("Blood 0.0.30"));
    assert.ok(text.includes("208 program"));
    assert.ok(text.includes("880"));
  }
  assert.match(pol.summary.en, /English or Turkish/i, "POL English summary must mention both languages");
  assert.match(pol.summary.en, /not limited to GPU/i, "POL English summary must clarify it is not limited to GPU");
  assert.match(pol.summary.tr, /İngilizce/i, "POL Turkish summary must mention İngilizce");
  assert.match(pol.summary.tr, /GPU ile sınırlı değil/i, "POL Turkish summary must clarify 'GPU ile sınırlı değil'");
  for (const forbidden of ["verified", "synthetic GPU lab", "verified by execution"]) {
    assert.equal(pol.summary.en.includes(forbidden), false, `English summary must not claim: ${forbidden}`);
    assert.equal(pol.summary.tr.includes(forbidden), false, `Turkish summary must not claim: ${forbidden}`);
  }
});

test("POL sits inside the gpu family with correct upstream, downstream, and sibling wiring", async () => {
  const data = await readData();
  const pol = data.applications.find((app) => app.code === "pol");
  const gpu = data.applications.find((app) => app.code === "gpu");
  const gex = data.applications.find((app) => app.code === "gex");
  const aia = data.applications.find((app) => app.code === "aia");
  assert.ok(gpu && gex && aia, "gpu, gex, and aia canonical records must exist");

  assert.ok(pol.upstreamApps.includes("gpu"), "POL upstream must include gpu");
  assert.ok(pol.downstreamApps.includes("pol") === false, "POL must not list itself as downstream");
  assert.ok(gpu.downstreamApps.includes("pol"), "GPU downstream must include pol");
  assert.ok(gpu.downstreamApps.includes("gex"), "GPU downstream must include gex");
  assert.equal(gpu.downstreamApps.includes("pol") && gpu.downstreamApps.includes("gex"), true);

  assert.equal(gex.parentApp, "gpu", "GEX must be parented under gpu");
  assert.equal(aia.downstreamApps.includes("pol"), false, "AIA downstream must NOT include pol");
  assert.equal(aia.upstreamApps.includes("pol"), false, "AIA upstream must NOT include pol");
});

test("POL learning diagram node is wired under gpu with learning-tool role alongside gex practice-lab", async () => {
  const data = await readData();
  const layout = learningDiagramLayout(data.applications);
  const pol = layout.nodes.find((node) => node.app.code === "pol");
  const gex = layout.nodes.find((node) => node.app.code === "gex");
  const gpu = layout.nodes.find((node) => node.app.code === "gpu");
  assert.ok(pol && gex && gpu, "pol, gex, and gpu nodes must all be rendered");
  assert.equal(pol.app.parentApp, "gpu", "pol node must report gpu as parentApp");
  assert.equal(pol.role, "learning-tool", "pol node role must be learning-tool");
  assert.notEqual(pol.role, "practice-lab", "pol must not wear the practice-lab role");
  assert.notEqual(pol.role, "map", "pol must not wear the map role reserved for AIA");
  assert.equal(gex.role, "practice-lab", "gex sibling must wear the practice-lab role");

  const edgeIds = layout.edges.map((edge) => edge.id);
  assert.ok(layout.families.some(({ code }) => code === "gpu"), "shared GPU frame expresses ownership of POL and GEX in the approved layout");
  assert.equal(edgeIds.includes("aia-to-pol"), false, "aia-to-pol edge must be absent");

  const gpuFamilyCodes = new Set(layout.nodes.filter((n) => n.app.parentApp === "gpu").map((n) => n.app.code));
  assert.ok(gpuFamilyCodes.has("pol") && gpuFamilyCodes.has("gex"), "both siblings must sit inside the gpu family");
  const gpuFamily = layout.families.find((f) => f.code === "gpu");
  assert.ok(gpuFamily, "gpu family bounding rect must exist");
  const inside = (rect, parent) =>
    rect.x >= parent.x &&
    rect.y >= parent.y &&
    rect.x + rect.width <= parent.x + parent.width &&
    rect.y + rect.height <= parent.y + parent.height;
  assert.ok(inside(pol, gpuFamily), "pol node must sit strictly inside the gpu family bounds");
  assert.ok(inside(gex, gpuFamily), "gex node must sit strictly inside the gpu family bounds");
  const disjoint = (a, b) =>
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y;
  assert.ok(disjoint(pol, gex), "pol and gex sibling rectangles must not overlap");
});

test("Every locale rendering exposes the gpu→pol wiring across diagram and application map", async () => {
  const data = await readData();
  for (const locale of ["en", "tr"]) {
    const diagramHtml = renderLearningDiagram({ locale, data });
    assert.match(diagramHtml, /data-learning-app="pol"/, `${locale}: diagram must include pol node`);
    const polDiagramTag = diagramHtml.match(/<a\b[^>]*data-learning-app="pol"[^>]*>/)?.[0] ?? "";
    assert.ok(polDiagramTag.length > 0, `${locale}: must extract exact pol opening tag`);
    assert.match(polDiagramTag, /data-learning-parent="gpu"/, `${locale}: pol tag must declare parent gpu`);
    assert.match(polDiagramTag, /role="learning-tool"/, `${locale}: pol tag must declare learning-tool role`);

    const mapHtml = renderApplicationMap({ locale, data, today });
    const polRow = mapHtml.match(/<tr[^>]*data-app-code="pol"[^>]*>[\s\S]*?<\/tr>/)?.[0] ?? "";
    assert.ok(polRow.length > 0, `${locale}: application map must include a POL row`);
    assert.match(polRow, /data-app-depth="1"/, `${locale}: POL row must sit at depth 1`);
    assert.match(polRow, /data-app-parent="gpu"/, `${locale}: POL row must declare gpu parent`);
    assert.match(polRow, /apps\/pol/);
    assert.match(polRow, /aserdargun\.com\/pol/);
    assert.match(polRow, /<code>pol<\/code>/);
  }
});

test("applicationHierarchy reports pol and gex at depth 1 under gpu", async () => {
  const data = await readData();
  const hierarchy = applicationHierarchy(data.applications);
  const polEntry = hierarchy.find(({ application }) => application.code === "pol");
  const gexEntry = hierarchy.find(({ application }) => application.code === "gex");
  assert.ok(polEntry && gexEntry, "pol and gex must appear in the hierarchy");
  assert.equal(polEntry.depth, 1, "pol must sit at depth 1 under gpu");
  assert.equal(gexEntry.depth, 1, "gex must sit at depth 1 under gpu");
  assert.equal(polEntry.application.parentApp, "gpu");
  assert.equal(gexEntry.application.parentApp, "gpu");
});

test("POL compiler jobs cover every language exactly once", async () => {
  const read = file => readFile(path.join(rootDir, file), "utf8");
  const source = await read("apps/pol/data/languages.js");
  const workflow = await read(".github/workflows/pol-standalone.yml");
  const languages = Array.from(source.matchAll(/^    id: '([a-z]+)',/gm), hit => hit[1]);
  const groups = Array.from(workflow.matchAll(/--languages ([a-z,]+)/g), hit => hit[1].split(","));
  assert.equal(languages.length, 16);
  assert.deepEqual(groups.flat().sort(), languages.sort());
  assert.match(workflow, /runs-on: macos-15[\s\S]*--languages asm,/);
});

test("POL tests every changed revision and combines both execution reports", async () => {
  const workflow = await readFile(path.join(rootDir, ".github/workflows/pol-standalone.yml"), "utf8");
  for (const event of ["push", "pull_request"]) {
    assert.ok(workflow.includes(event + ":\n    paths: ['apps/pol/**', '.github/workflows/pol-standalone.yml']"));
  }
  assert.doesNotMatch(workflow, /if: github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /needs: \[macos, linux\]/);
  for (const host of ["linux", "macos"]) {
    assert.ok(workflow.includes('--report "$RUNNER_TEMP/' + host + '.json"'));
    assert.ok(workflow.includes('--merge "$RUNNER_TEMP/reports/' + host + '.json"'));
  }
  assert.match(workflow, /verify\.mjs --no-write --merge/);
});
