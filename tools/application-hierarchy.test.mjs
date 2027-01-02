import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { applicationHierarchy, applicationParents } from "./application-hierarchy.mjs";
import { learningDiagramLayout, STAGES, STAGE_COPY_MIN_LINE_HEIGHT, wrap } from "./learning-diagram.mjs";
import { validateLivingSystemData } from "./living-system-data.mjs";
import { renderApplicationMap } from "./render-living-system.mjs";

const data = JSON.parse(await readFile(new URL("../data/living-system.json", import.meta.url), "utf8"));
const today = new Date();

test("new parents, children and grandchildren group by ownership regardless of input order or kind", () => {
  const apps = [
    { code: "kid", parentApp: "new", kind: "atlas" },
    { code: "peer", kind: "lab", upstreamApps: ["new"] },
    { code: "sub", parentApp: "kid" },
    { code: "new", parentApp: null },
  ];
  assert.deepEqual(applicationHierarchy(apps).map(({ application, depth }) => [application.code, depth]), [
    ["peer", 0], ["new", 0], ["kid", 1], ["sub", 2],
  ]);
});

test("new sub-applications automatically get localized ownership and adjacent rows in the application map", () => {
  const extended = structuredClone(data);
  extended.applications.unshift({ ...structuredClone(data.applications.find((app) => app.code === "gex")), code: "xyz", parentApp: "gpu", kind: "atlas", address: "https://xyz.aserdargun.com/", repository: "https://github.com/aserdargun/xyz-aserdargun-com" });
  for (const locale of ["en", "tr"]) {
    const map = renderApplicationMap({ locale, data: extended, today });
    assert.match(map, /data-app-code="xyz"[^>]*data-app-depth="1"[^>]*data-app-parent="gpu"/);
    const rowOrder = [...map.matchAll(/data-app-code="([a-z]+)"/g)].map((match) => match[1]);
    assert.equal(rowOrder[rowOrder.indexOf("gpu") + 1], "xyz");
    assert.ok(map.includes(locale === "tr" ? "GPU alt uygulaması" : "Sub-application of GPU"));
  }
});

test("ownership rejects missing parents, self-parenting, cycles and inconsistent layers", () => {
  for (const [mutate, expected] of [
    [(apps) => { apps.find((app) => app.code === "gex").parentApp = "zzz"; }, "relationship-unresolved"],
    [(apps) => { apps.find((app) => app.code === "gex").parentApp = "gex"; }, "hierarchy-cycle"],
    [(apps) => { apps.find((app) => app.code === "gpu").parentApp = "gex"; }, "hierarchy-cycle"],
    [(apps) => { apps.find((app) => app.code === "gex").portfolioLayer = "physical-ai"; }, "hierarchy-layer"],
    [(apps) => { apps.find((app) => app.code === "gpu").downstreamApps = ["llm"]; }, "hierarchy-relationship"],
  ]) {
    const changed = structuredClone(data);
    mutate(changed.applications);
    const result = validateLivingSystemData(changed, { today });
    assert.ok(result.errors.some((error) => error.code === expected), JSON.stringify(result.errors));
  }
});

function segments(path) {
  let current;
  const result = [];
  for (const [, command, first, second] of path.matchAll(/([MHV])\s*([\d.]+)(?:\s+([\d.]+))?/g)) {
    const next = command === "M" ? { x: +first, y: +second } : command === "H" ? { x: +first, y: current.y } : { x: current.x, y: +first };
    if (current && (current.x !== next.x || current.y !== next.y)) result.push([current, next]);
    current = next;
  }
  return result;
}

const overlap = (a, b, c, d) => Math.min(Math.max(a, b), Math.max(c, d)) > Math.max(Math.min(a, b), Math.min(c, d));
const inside = (value, a, b) => value > Math.min(a, b) && value < Math.max(a, b);

test("BLD follows POL at the second level of the bilingual compute catalog", () => {
  const rows = applicationHierarchy(data.applications);
  const pol = rows.findIndex(row => row.application.code === "pol");
  const { application, depth } = rows[pol + 1];
  assert.equal(application.code, "bld");
  assert.equal(depth, 2);
  assert.equal(application.parentApp, "pol");
  assert.deepEqual(application.upstreamApps, ["pol"]);
  assert.ok(rows[pol].application.downstreamApps.includes("bld"));
  for (const locale of ["en", "tr"]) {
    const html = renderApplicationMap({ locale, data, today });
    assert.match(html, /data-app-code="bld"[^>]*data-app-depth="2" data-app-parent="pol"/);
    assert.ok(html.includes('href="https://aserdargun.com/bld/?lang=' + locale + '"'));
  }
});

test("CPU sits left of GPU inside the same compute frame while both remain peer applications", () => {
  const cpu = data.applications.find(({ code }) => code === "cpu");
  assert.deepEqual(applicationParents(cpu), []);
  assert.equal(cpu.portfolioLayer, "foundation");
  const { nodes, families, edges } = learningDiagramLayout(data.applications);
  const byCode = (code) => nodes.find(({ app }) => app.code === code);
  const compute = families.find(({ code }) => code === "gpu");
  assert.deepEqual(compute.members, ["cpu", "gpu", "rtx", "pol", "gex", "bld"]);
  assert.ok(!families.some(({ code }) => code === "cpu"));
  assert.equal(byCode("cpu").y, byCode("gpu").y);
  assert.equal(byCode("cpu").width, byCode("gpu").width);
  assert.equal(byCode("cpu").height, byCode("gpu").height);
  assert.equal(byCode("cpu").x, byCode("pol").x);
  assert.equal(byCode("gpu").x, byCode("gex").x);
  assert.ok(byCode("cpu").x + byCode("cpu").width < byCode("gpu").x);
  for (const code of compute.members) {
    const node = byCode(code);
    assert.ok(node.x > compute.x && node.x + node.width < compute.x + compute.width);
    assert.ok(node.y > compute.y && node.y + node.height < compute.y + compute.height);
  }
  assert.ok(!edges.some(({ id }) => id.startsWith("cpu-to-")));
  for (const locale of ["en", "tr"]) {
    const map = renderApplicationMap({ locale, data, today });
    assert.match(map, /data-app-code="cpu"[^>]*data-app-layer="foundation"[^>]*data-app-depth="0"/);
    assert.ok(map.includes(cpu.title[locale]));
    assert.ok(map.includes('href="https://aserdargun.com/cpu/?lang=' + locale + '"'));
  }
});

test("all diagram boxes are disjoint; framed children stay inside their owning family", () => {
  const { nodes, families } = learningDiagramLayout(data.applications);
  for (const [i, node] of nodes.entries()) {
    for (const other of nodes.slice(i + 1)) {
      assert.ok(!(overlap(node.x, node.x + node.width, other.x, other.x + other.width) && overlap(node.y, node.y + node.height, other.y, other.y + other.height)), `${node.app.code} overlaps ${other.app.code}`);
    }
    if (node.app.parentApp) {
      const parent = nodes.find((item) => item.app.code === node.app.parentApp);
      const family = families.find((item) => item.members.includes(node.app.code) && item.members.includes(parent.app.code));
      assert.ok(node.width < parent.width, `${node.app.code} should be narrower than its parent`);
      assert.ok(family);
      for (const member of [node, parent]) {
        assert.ok(member.x > family.x && member.x + member.width < family.x + family.width && member.y > family.y && member.y + member.height < family.y + family.height);
      }
    }
  }
});

test("every arrow and connector avoids box interiors and other routes; shared bus joins are explicit", () => {
  const { nodes, families, edges, connectors, junctions } = learningDiagramLayout(data.applications);
  const paths = [...edges, ...connectors];
  const lines = paths.flatMap((edge) => segments(edge.path).map(([a, b]) => ({ id: edge.id, a, b })));
  for (const [index, { id, a, b }] of lines.entries()) {
    for (const node of nodes) {
      const crosses = a.x === b.x
        ? inside(a.x, node.x, node.x + node.width) && overlap(a.y, b.y, node.y, node.y + node.height)
        : inside(a.y, node.y, node.y + node.height) && overlap(a.x, b.x, node.x, node.x + node.width);
      assert.ok(!crosses, `${id} crosses ${node.app.code}`);
    }
    for (const family of families) {
      const endpoints = id.split("-to-");
      const belongs = endpoints.some((code) => code === family.code || family.members.includes(code));
      if (belongs) continue;
      const crosses = a.x === b.x
        ? inside(a.x, family.x, family.x + family.width) && overlap(a.y, b.y, family.y, family.y + family.height)
        : inside(a.y, family.y, family.y + family.height) && overlap(a.x, b.x, family.x, family.x + family.width);
      assert.ok(!crosses, `${id} crosses unrelated ${family.code} frame`);
    }
    for (const other of lines.slice(index + 1)) {
      if (id === other.id) continue;
      const { a: c, b: d } = other;
      if ((a.x === b.x) === (c.x === d.x)) {
        const coincides = a.x === b.x ? a.x === c.x && overlap(a.y, b.y, c.y, d.y) : a.y === c.y && overlap(a.x, b.x, c.x, d.x);
        assert.ok(!coincides, `${id} overlaps ${other.id}`);
      } else {
        const [v1, v2, h1, h2] = a.x === b.x ? [a, b, c, d] : [c, d, a, b];
        const touches = v1.x >= Math.min(h1.x, h2.x) && v1.x <= Math.max(h1.x, h2.x)
          && h1.y >= Math.min(v1.y, v2.y) && h1.y <= Math.max(v1.y, v2.y);
        const junction = junctions.some(({ x, y }) => x === v1.x && y === h1.y);
        assert.ok(!touches || junction, `${id} crosses or touches ${other.id}`);
      }
    }
  }
});


test("DCL has two equal owners and one visible entry in each portfolio view", () => {
  const dcl = data.applications.find((app) => app.code === "dcl");
  assert.deepEqual(applicationParents(dcl), ["cld", "lcl"]);
  const rows = applicationHierarchy(data.applications);
  const position = rows.findIndex(({ application }) => application.code === "dcl");
  assert.equal(rows[position].depth, 1);
  for (const code of applicationParents(dcl)) assert.ok(rows.findIndex(({ application }) => application.code === code) < position);
  for (const locale of ["en", "tr"]) {
    const ownership = locale === "tr" ? "CLD + LCL ortak laboratuvarı" : "Shared laboratory of CLD + LCL";
    for (const [html, attribute] of [[renderApplicationMap({ locale, data, today }), "data-app-code"]]) {
      assert.equal(html.split(`${attribute}="dcl"`).length - 1, 1);
      assert.ok(html.includes('data-app-parents="cld lcl"'));
      assert.ok(html.includes(ownership));
    }
  }
  const { nodes, families, edges } = learningDiagramLayout(data.applications);
  const family = families.find(({ code }) => code === "deployment");
  assert.deepEqual([...family.members].sort(), ["cld", "dcl", "lcl"]);
  const byCode = (code) => nodes.find(({ app }) => app.code === code);
  assert.ok(byCode("lcl").x + byCode("lcl").width < byCode("cld").x);
  assert.equal(byCode("lcl").y, byCode("cld").y);
  assert.equal(byCode("dcl").cx, family.x + family.width / 2);
  for (const code of family.members) {
    const node = byCode(code);
    assert.ok(node.x > family.x && node.x + node.width < family.x + family.width);
    assert.ok(node.y > family.y && node.y + node.height < family.y + family.height);
  }
  for (const code of applicationParents(dcl)) {
    assert.ok(byCode(code).y + byCode(code).height < byCode("dcl").y);
    assert.ok(!edges.some((edge) => edge.id === `${code}-to-dcl`), "shared ownership is expressed by containment");
  }
});

test("shared ownership validates both parents and detects cycles through either branch", () => {
  for (const [mutate, expected] of [
    [(apps) => { apps.find((app) => app.code === "dcl").sharedParentApps = ["cld", "zzz"]; }, "relationship-unresolved"],
    [(apps) => { apps.find((app) => app.code === "dcl").sharedParentApps = ["cld", "cld"]; }, "invalid-shared-parents"],
    [(apps) => { apps.find((app) => app.code === "dcl").sharedParentApps = null; }, "invalid-shared-parents"],
    [(apps) => { apps.find((app) => app.code === "dcl").parentApp = "cld"; }, "invalid-shared-parents"],
    ...["cld", "lcl"].flatMap((code) => [
      [(apps) => { apps.find((app) => app.code === code).parentApp = "dcl"; }, "hierarchy-cycle"],
      [(apps) => { apps.find((app) => app.code === code).downstreamApps = []; }, "hierarchy-relationship"],
      [(apps) => { apps.find((app) => app.code === code).portfolioLayer = "foundation"; }, "hierarchy-layer"],
    ]),
  ]) {
    const changed = structuredClone(data);
    mutate(changed.applications);
    const result = validateLivingSystemData(changed, { today });
    assert.ok(result.errors.some((error) => error.code === expected), JSON.stringify(result.errors));
  }
});


test("the approved diagram has one node per application and eleven non-overlapping frames", () => {
  const { nodes, families, edges } = learningDiagramLayout(data.applications);
  assert.equal(nodes.length, data.applications.length);
  assert.equal(new Set(nodes.map(({ app }) => app.code)).size, data.applications.length);
  assert.deepEqual(families.map(({ code }) => code), ["llm", "gpu", "vis", "usl", "hns", "ctx", "deployment", "wfm", "swi", "itl", "eng"]);
  for (const [i, frame] of families.entries()) {
    for (const other of families.slice(i + 1)) {
      assert.ok(!(overlap(frame.x, frame.x + frame.width, other.x, other.x + other.width) && overlap(frame.y, frame.y + frame.height, other.y, other.y + other.height)), `${frame.code} overlaps ${other.code}`);
    }
    for (const node of nodes) {
      if (frame.members.includes(node.app.code)) continue;
      assert.ok(!(overlap(frame.x, frame.x + frame.width, node.x, node.x + node.width) && overlap(frame.y, frame.y + frame.height, node.y, node.y + node.height)), `${frame.code} encloses unrelated ${node.app.code}`);
    }
  }
  assert.deepEqual(edges.filter(({bidirectional}) => bidirectional).map(({id}) => id), ["ctx-to-sec", "ctx-to-evl"]);
  const deployment = families.find(({ code }) => code === "deployment");
  const branchLengths = ["deployment-to-wfm", "deployment-to-swi"].map((id, index) => {
    const route = segments(edges.find((edge) => edge.id === id).path);
    const [start, next] = route[0];
    assert.deepEqual(start, { x: deployment.x + index * deployment.width, y: deployment.y + deployment.height / 2 }, `${id} starts at the deployment side midpoint`);
    assert.equal(next.y, start.y);
    assert.ok(index === 0 ? next.x < start.x : next.x > start.x, `${id} exits away from the frame`);
    assert.equal(route.length, 2, `${id} turns once then descends directly to the target frame`);
    return route.reduce((length, [a, b]) => length + Math.abs(b.x - a.x) + Math.abs(b.y - a.y), 0);
  });
  assert.equal(branchLengths[0], branchLengths[1], "physical-AI arrows have equal total lengths");
  // Incoming routes to framed applications land on the frame, and an arrow
  // between two framed applications meets a midpoint on both ends. No arrow tip
  // is allowed to stop at a box edge: the frame is the attachment surface.
  const framedTargets = ["llm", "gpu", "usl", "vis", "hns", "ctx", "deployment", "wfm", "swi", "itl", "eng"];
  for (const edge of edges) {
    const targetCode = edge.id.split("-to-")[1];
    const target = framedTargets.includes(targetCode)
      ? families.find(({code}) => code === targetCode)
      : nodes.find(({app}) => app.code === targetCode);
    assert.ok(target, edge.id);
    const route = segments(edge.path);
    const tip = target;
    const point = route.at(-1)[1];
    if (edge.id === "aia-to-llm") {
      const aia = nodes.find(({app}) => app.code === "aia");
      assert.deepEqual(route[0][0], { x: aia.x, y: aia.y + aia.height / 2 }, `${edge.id} must leave the architect on its left midpoint`);
      assert.deepEqual(point, { x: target.x + target.width / 2, y: target.y }, `${edge.id} must meet the top midpoint of the serving frame`);
    } else if (edge.id === "aia-to-gpu") {
      const aia = nodes.find(({app}) => app.code === "aia");
      assert.deepEqual(route[0][0], { x: aia.x + aia.width / 2, y: aia.y + aia.height }, `${edge.id} must leave the architect on its bottom midpoint`);
      assert.equal(route.length, 1, `${edge.id} runs straight down the runtime column`);
      assert.deepEqual(point, { x: target.x + target.width / 2, y: target.y }, `${edge.id} must meet the top midpoint of the kernel frame`);
    } else if (edge.id === "aia-to-vis") {
      const aia = nodes.find(({app}) => app.code === "aia");
      assert.deepEqual(route[0][0], { x: aia.x + aia.width, y: aia.y + aia.height / 2 }, `${edge.id} must leave the architect on its right midpoint`);
      assert.deepEqual(point, { x: target.x + target.width / 2, y: target.y }, `${edge.id} must meet the top midpoint of the vision frame`);
    } else if (edge.id === "gpu-to-vis") {
      const gpuFrame = families.find(({code}) => code === "gpu");
      assert.deepEqual(route[0][0], { x: gpuFrame.x + gpuFrame.width, y: gpuFrame.y + gpuFrame.height / 2 }, `${edge.id} leaves the kernel frame laterally`);
      assert.equal(route.length, 1, `${edge.id} is one straight horizontal`);
      assert.deepEqual(point, { x: target.x, y: target.y + target.height / 2 }, `${edge.id} must meet the left midpoint of the vision frame`);
    } else if (edge.id === "vis-to-usl") {
      const visFrame = families.find(({code}) => code === "vis");
      const uslFrame = families.find(({code}) => code === "usl");
      assert.deepEqual(route[0][0], { x: visFrame.x + visFrame.width / 2, y: visFrame.y + visFrame.height }, `${edge.id} must leave the vision frame on its bottom midpoint`);
      assert.deepEqual(point, { x: uslFrame.x + uslFrame.width, y: uslFrame.y + uslFrame.height / 2 }, `${edge.id} must meet the right midpoint of the adaptation frame`);
    } else if (edge.id === "llm-to-usl") {
      const llmFrame = families.find(({code}) => code === "llm");
      const uslFrame = families.find(({code}) => code === "usl");
      assert.deepEqual(route[0][0], { x: llmFrame.x + llmFrame.width / 2, y: llmFrame.y + llmFrame.height }, `${edge.id} must leave the serving frame on its bottom midpoint`);
      assert.deepEqual(point, { x: uslFrame.x, y: uslFrame.y + uslFrame.height / 2 }, `${edge.id} must meet the left midpoint of the adaptation frame`);
    } else if (targetCode === "itl") {
      const source = families.find(({code}) => code === edge.id.split("-to-")[0]);
      assert.deepEqual(segments(edge.path)[0][0], { x: source.x + source.width / 2, y: source.y + source.height });
      assert.deepEqual(point, { x: edge.id === "wfm-to-itl" ? target.x : target.x + target.width, y: target.y + target.height / 2 });
    } else if (edge.id === "ctx-to-deployment") {
      const ctx = families.find(({code}) => code === "ctx");
      assert.deepEqual(segments(edge.path)[0][0], { x: ctx.x + ctx.width / 2, y: ctx.y + ctx.height });
      assert.deepEqual(point, { x: target.x + target.width / 2, y: target.y });
      assert.equal(segments(edge.path).length, 1, "context connects vertically to deployment");
    } else if (edge.id === "gpu-to-llm") {
      const gpuFrame = families.find(({code}) => code === "gpu");
      assert.deepEqual(segments(edge.path)[0][0], { x: gpuFrame.x, y: gpuFrame.y + gpuFrame.height / 2 }, `${edge.id} leaves the kernel frame laterally`);
      assert.deepEqual(point, { x: target.x + target.width, y: target.y + target.height / 2 }, `${edge.id} must meet the right midpoint of the serving frame`);
    } else if (edge.id === "gpu-to-usl") {
      const gpuFrame = families.find(({code}) => code === "gpu");
      const runtime = nodes.find(({app}) => app.code === "usl");
      const column = runtime.x + runtime.width / 2;
      assert.deepEqual(segments(edge.path)[0][0], { x: column, y: gpuFrame.y + gpuFrame.height }, `${edge.id} drops out of the kernel frame on the runtime column`);
      assert.equal(segments(edge.path).length, 1, `${edge.id} runs straight down the runtime column`);
      assert.deepEqual(point, { x: column, y: target.y }, `${edge.id} enters the runtime lane from the top centre`);
    } else if (edge.id === "usl-to-hns") {
      const uslFrame = families.find(({code}) => code === "usl");
      assert.deepEqual(route[0][0], { x: uslFrame.x + uslFrame.width / 2, y: uslFrame.y + uslFrame.height }, `${edge.id} must leave the adaptation frame on its bottom midpoint`);
      assert.equal(route.length, 1, `${edge.id} runs straight down the runtime column`);
      assert.deepEqual(point, { x: target.x + target.width / 2, y: target.y }, `${edge.id} must touch the top midpoint of the harness frame`);
    } else if (["hns", "ctx", "deployment", "wfm", "swi", "itl", "eng"].includes(targetCode)) {
      assert.deepEqual(point, { x: target.x + target.width / 2, y: target.y }, `${edge.id} must touch the top midpoint of its target frame`);
    }
    assert.ok(((point.x === tip.x || point.x === tip.x + tip.width) && point.y >= tip.y && point.y <= tip.y + tip.height)
      || ((point.y === tip.y || point.y === tip.y + tip.height) && point.x >= tip.x && point.x <= tip.x + tip.width), `${edge.id} misses target boundary`);
  }
});

// Lane rhythm is a measured contract: each stage band wraps the content it owns
// with the same empty space above and below, and neighbouring bands share their
// rule so the gutter between two lanes is one uniform gap.
const LANE_CONTENT = [
  ["ARCHITECT", ["aia"], []],
  ["FOUNDATION", ["cpu", "rtx", "llm", "tfl", "dlm", "gpu", "pol", "gex", "bld", "vis", "cvl"], ["llm", "gpu", "vis"]],
  ["RUNTIME", ["usl", "adp", "rlv"], ["usl"]],
  ["AGENT SYSTEM", ["hns", "arl", "dpl", "lha", "cul", "agr", "aos", "rsi", "dgm"], ["hns"]],
  ["CONTEXT & ASSURANCE", ["ctx", "mem", "sec", "evl"], ["ctx"]],
  ["DEPLOYMENT", ["lcl", "cld", "dcl"], ["deployment"]],
  ["PHYSICAL AI", ["wfm", "wml", "jpa", "prh", "swi", "ant", "bee"], ["wfm", "swi"]],
  ["INDUSTRIAL TWIN", ["itl", "pdt", "dtr", "tsf", "aud"], ["itl"]],
  ["EMBODIED AI", ["eng", "vla", "hex"], ["eng"]],
  ["LEARNING GAME", ["ilm"], []],
];
const STAGE_PADDING = 22;

test("every stage band is vertically balanced around its own content", () => {
  const { nodes, families } = learningDiagramLayout(data.applications);
  assert.deepEqual(STAGES.map(([, , en]) => en), LANE_CONTENT.map(([name]) => name));
  const nodeByCode = new Map(nodes.map((node) => [node.app.code, node]));
  const familyByCode = new Map(families.map((family) => [family.code, family]));
  const owned = new Set();
  LANE_CONTENT.forEach(([name, codes, frameCodes], index) => {
    const [bandTop, bandBottom] = STAGES[index];
    if (index > 0) assert.equal(bandTop, STAGES[index - 1][1], `${name} must share the previous lane's bottom rule`);
    const boxes = [...codes.map((code) => nodeByCode.get(code)), ...frameCodes.map((code) => familyByCode.get(code))];
    for (const box of boxes) assert.ok(box, `${name} owns an unknown box`);
    for (const code of codes) owned.add(code);
    const top = Math.min(...boxes.map((box) => box.y));
    const bottom = Math.max(...boxes.map((box) => box.y + box.height));
    assert.equal(top - bandTop, bandBottom - bottom, `${name} must keep equal whitespace above and below its content`);
    assert.equal(top - bandTop, STAGE_PADDING, `${name} must use the shared ${STAGE_PADDING}px lane padding`);
  });
  assert.deepEqual([...owned].sort(), nodes.map(({ app }) => app.code).sort(), "every node must belong to exactly one stage band");
});

// A band squeezes its stage copy to fit. A short lane with long copy therefore
// prints its own lines on top of each other, which no padding measurement sees.
test("no stage band lays its own copy out tighter than the copy line height", () => {
  for (const [top, bottom, name, , enCopy, trCopy] of STAGES) {
    for (const copy of [enCopy, trCopy]) {
      const lines = wrap(copy, 29).length;
      const lineHeight = Math.min(19, (bottom - top - 70) / Math.max(1, lines - 1));
      assert.ok(
        lineHeight >= STAGE_COPY_MIN_LINE_HEIGHT,
        `${name} prints ${lines} copy lines ${lineHeight}px apart in a ${bottom - top}px band`,
      );
    }
  }
});
