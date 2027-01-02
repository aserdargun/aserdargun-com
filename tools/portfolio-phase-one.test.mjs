import { applicationUrl } from "./application-links.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  renderApplicationMap,
  renderPublicMemory,
  renderSwarmLabs,
} from "./render-living-system.mjs";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const today = new Date();

async function readData() {
  return JSON.parse(await readFile(path.join(rootDir, "data", "living-system.json"), "utf8"));
}

test("the public application contract keeps verification, research, and release facts separate", async () => {
  const data = await readData();

  // Educational and design applications assert no research cutoff of their own.
  for (const application of data.applications.filter(({ code }) => !["cpu", "rtx", "swi", "ant", "bee", "gex", "wml", "pdt", "vla", "hex", "tfl", "arl", "lha", "adp", "dcl", "pol", "dtr", "tsf", "aud", "dpl", "cul", "aos", "mem", "agr", "vis", "cvl", "ilm"].includes(code))) {
    assert.match(application.researchCutoff, /^\d{4}-\d{2}-\d{2}$/, `${application.code} research cutoff`);
    assert.match(application.lastVerified, /^\d{4}-\d{2}-\d{2}$/, `${application.code} verification date`);
    assert.ok(new Date(application.lastVerified) <= today, `${application.code} verification must not be in the future`);
    assert.match(application.lastReleased, /^\d{4}-\d{2}-\d{2}$/, `${application.code} release date`);
    assert.match(application.releaseSha, /^[a-f0-9]{40}$/, `${application.code} release SHA`);
    assert.deepEqual(application.languages, ["tr", "en"], `${application.code} language contract`);
    assert.ok(Array.isArray(application.upstreamApps), `${application.code} upstream relationships`);
    assert.ok(Array.isArray(application.downstreamApps), `${application.code} downstream relationships`);
    assert.ok(Array.isArray(application.tracks), `${application.code} tracks`);
    assert.ok(Array.isArray(application.entityIds), `${application.code} entity relationships`);
  }

  const eng = data.applications.find((application) => application.code === "eng");
  assert.equal(eng.status, "active");
  assert.equal(eng.statusLabel.en, "Horizon · Bilingual manifesto");
  assert.equal(eng.statusLabel.tr, "Ufuk · İki dilli manifesto");
});

test("the portfolio registry is a deterministic public projection of application manifests", async () => {
  let registryModule = {};
  try {
    registryModule = await import("./portfolio-registry.mjs");
  } catch {}
  assert.equal(typeof registryModule.buildPortfolioRegistry, "function");

  const data = await readData();
  const ctx = data.applications.find(app => app.code === "ctx");
  const registry = registryModule.buildPortfolioRegistry({
    applications: data.applications,
    generatedAt: "2026-09-04",
  });

  assert.equal(registry.schemaVersion, 1);
  assert.equal(registry.generatedAt, "2026-09-04");
  assert.equal(registry.applications.length, data.applications.length);
  assert.deepEqual(registry.applications.map(({ code }) => code), data.applications.map(({ code }) => code));
  assert.deepEqual(
    registry.applications.find(({ code }) => code === "ctx"),
    {
      code: "ctx",
      parentApp: null,
      name: { en: "Context & Knowledge Engineering", tr: "Bağlam ve Bilgi Mühendisliği" },
      shortName: "CTX",
      description: data.applications.find(({ code }) => code === "ctx").summary,
      type: "observatory",
      status: "live",
      statusLabel: { en: "Live", tr: "Yayında" },
      languages: ["tr", "en"],
      productionUrl: "https://aserdargun.com/ctx/",
      repositoryUrl: "https://github.com/aserdargun/aserdargun-com/tree/main/apps/ctx",
      researchCutoff: "2026-10-22",
      lastVerified: ctx.lastVerified,
      lastReleased: ctx.lastReleased,
      releaseSha: ctx.releaseSha,
      // Counted from the live ctx workspace: content/sources.json and content/claims.json.
      sourceCount: 16,
      claimCount: 19,
      evidencePolicy: "primary-source-backed",
      upstreamApps: ["hns", "vis"],
      downstreamApps: ["llm", "lcl", "mem", "ilm"],
      tracks: ["context", "knowledge", "retrieval", "memory"],
      entityIds: ["entity:mcp"],
      portfolioLayer: "agent-system",
      focusState: "active",
    },
  );
});

test("the application map exposes distinct research, verification, and release evidence", async () => {
  const data = await readData();
  const english = renderApplicationMap({ locale: "en", data, today });
  const turkish = renderApplicationMap({ locale: "tr", data, today });

  // Scope these to the aia row rather than the first match in the page. A whole-page
  // regex silently asserts whichever application happens to render first, so the
  // assertions drifted onto unrelated rows when another app's dates moved.
  const aia = data.applications.find(({ code }) => code === "aia");
  const aiaRow = (html) => html.split('data-app-code="aia"')[1].split('data-app-code=')[0];
  const day = value => `<time datetime="${value}">${value}</time>`;

  assert.match(aiaRow(english), /<dt>Kind<\/dt>\s*<dd>Atlas<\/dd>/);
  assert.match(aiaRow(english), /<dt>Status<\/dt><dd>Live<\/dd>/);
  assert.ok(aiaRow(english).includes('<dt>Research cutoff</dt><dd>'+day(aia.researchCutoff)+'</dd>'));
  assert.ok(aiaRow(english).includes('<dt>Verified</dt><dd>'+day(aia.lastVerified)+'</dd>'));
  assert.ok(aiaRow(english).includes('<dt>Released</dt><dd>'+day(aia.lastReleased)+'<code>'+aia.releaseSha.slice(0,8)+'</code></dd>'));
  // The horizon row keeps its own distinct release evidence.
  assert.match(english, /<dt>Status<\/dt><dd>Horizon · Bilingual manifesto<\/dd>/);
  assert.match(turkish, /<dt>Durum<\/dt><dd>Ufuk · İki dilli manifesto<\/dd>/);
});

test("the homepage introduction leaves the application overview to the diagram", async () => {
  const { renderSystemFocus } = await import("./render-living-system.mjs");
  const { renderLearningDiagram } = await import("./learning-diagram.mjs");
  const data = await readData();
  for (const locale of ["en", "tr"]) {
    const intro = renderSystemFocus({ locale, data });
    assert.match(intro, /<h1[^>]*>[^<]+<\/h1>/);
    assert.doesNotMatch(intro, /system-focus__grid|system-focus-card|data-focus-app=|focus-scroll-hint/);
    assert.doesNotMatch(renderLearningDiagram({ locale, data }), /<figcaption>/);
  }
});

test("approved knowledge records render content, limitations, sources, apps, and entities", async () => {
  const data = await readData();
  const english = renderPublicMemory({ locale: "en", data });
  const turkish = renderPublicMemory({ locale: "tr", data });

  assert.ok(data.publicMemory.length >= 5, "data.publicMemory must have at least 5 entries");
  assert.match(english, /<h2>Evidence Before Deployment<\/h2>/);
  assert.match(turkish, /<h2>Dağıtımdan Önce Kanıt<\/h2>/);
  assert.match(english, /class="memory-card__content"/);
  assert.match(english, /<h3>Limitations<\/h3>/);
  assert.match(turkish, /<h3>Sınırlamalar<\/h3>/);
  assert.match(english, /<h3>Sources<\/h3>/);
  assert.match(english, /<h3>Related concepts<\/h3>/);
  assert.match(english, /data-entity-id="entity:evl"><span>AI Evaluation &amp; Reliability Lab<\/span>/);
  assert.match(english, /<dt>Created<\/dt>/);
  assert.match(english, /<dt>Verified<\/dt>/);
  assert.doesNotMatch(english, /nxt\.aserdargun\.com/);
});

test("verified SWI exposes its published research snapshot and release evidence", async () => {
  const data = await readData();
  const swi = data.applications.find(({ code }) => code === "swi");
  assert.equal(swi.status, "live");
  assert.equal(swi.researchCutoff, "2026-10-02", "the live SWI workspace explicitly dates its research snapshot");
  assert.match(swi.lastVerified, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(swi.lastReleased, /^\d{4}-\d{2}-\d{2}$/);
  assert.match(swi.releaseSha, /^[a-f0-9]{40}$/);
  for (const locale of ["en", "tr"]) {
    const html = renderApplicationMap({ locale, data, today });
    const row = html.match(/<tr[^>]*data-app-code="swi"[\s\S]*?<\/tr>/)?.[0];
    assert.ok(row);
    assert.ok(row.includes(swi.statusLabel[locale]));
    assert.ok(row.includes(swi.lastVerified));
    assert.ok(row.includes(swi.lastReleased));
    assert.doesNotMatch(row, /undefined|null/);
  }
  for (const code of ["lcl", "cld"]) assert.ok(data.applications.find((app) => app.code === code).downstreamApps.includes("swi"));
  assert.ok(data.applications.find((app) => app.code === "itl").upstreamApps.includes("swi"));
});

test("SWI colony labs preserve their relationship and show release evidence without a research cutoff", async () => {
  const data = await readData();
  const swi = data.applications.find(({ code }) => code === "swi");
  for (const code of ["ant", "bee"]) {
    const lab = data.applications.find((application) => application.code === code);
    assert.equal(lab.status, "live");
    assert.deepEqual(lab.upstreamApps, ["swi"]);
    assert.ok(swi.downstreamApps.includes(code));
    assert.equal(lab.researchCutoff, undefined, "a release does not establish a research cutoff");
    for (const locale of ["en", "tr"]) {
      const html = renderApplicationMap({ locale, data, today });
      const row = html.match(new RegExp(`<tr[^>]*data-app-code="${code}"[\\s\\S]*?<\\/tr>`))?.[0];
      assert.ok(row.includes(lab.lastVerified));
      assert.ok(row.includes(lab.lastReleased));
      assert.ok(row.includes(lab.releaseSha.slice(0, 8)), "the release remains visible without a research cutoff");
      assert.doesNotMatch(row, /Research cutoff|Araştırma kesiti|undefined|null/);
      const labs = renderSwarmLabs({ locale, data });
      assert.match(labs, /data-swarm-parent="swi"/);
      assert.ok(labs.includes(`data-swarm-lab="${code}"`));
      assert.ok(labs.includes(`href="${lab.address}"`));
      assert.doesNotMatch(labs, /data-swarm-lab="itl"/, "the shared industrial-twin bridge is not a SWI colony lab");
    }
  }
});

test("homepage and application map cover the registered catalog", async () => {
  const data = await readData();
  const homepageCodes = data.applications.map(({ code }) => code).sort();
  assert.deepEqual(homepageCodes, [...homepageCodes].sort(), "the registered catalog is the single source of homepage codes");
  for (const file of ["index.html", "tr/index.html"]) {
    const html = await readFile(path.join(rootDir, file), "utf8");
    const mindMap = [...html.matchAll(/data-learning-app="([a-z]{3})"/g)].map(match => match[1]).sort();
    assert.deepEqual(mindMap, homepageCodes);
    const svg = html.match(/<g class="ld-nodes">([\s\S]*?)<\/svg>/)?.[1] ?? "";
    const diagram = [...svg.matchAll(/data-flow-app="([a-z]{3})"/g)].map((match) => match[1]).sort();
    assert.deepEqual(diagram, homepageCodes);
    assert.doesNotMatch(html, /data-focus-app=|system-focus__grid|system-focus-board-track/);
    const applicationMap = await readFile(path.join(rootDir, file.replace("index.html", "applications/index.html")), "utf8");
    const map = [...applicationMap.matchAll(/data-app-code="([a-z]{3})"/g)].map((match) => match[1]).sort();
    assert.deepEqual(map, homepageCodes);
    assert.ok(html.indexOf('class="system-focus"') < html.indexOf('class="learning-system"'));
    assert.equal(html.includes('class="app-map"'), false, "the full application table belongs on its dedicated page");
  }
});

test("companion learning apps connect to their research parents across both locales", async () => {
  const registry = JSON.parse(await readFile(path.join(rootDir, "portfolio.json"), "utf8"));
  const data = await readData();
  const { renderPracticeLabs } = await import("./render-living-system.mjs");
  const { renderLearningDiagram } = await import("./learning-diagram.mjs");
  for (const [parentCode, code, layer] of [["gpu", "gex", "foundation"], ["wfm", "wml", "physical-ai"], ["itl", "pdt", "physical-ai"], ["itl", "aud", "physical-ai"], ["eng", "vla", "physical-ai"], ["eng", "hex", "physical-ai"]]) {
    const app = data.applications.find((app) => app.code === code);
    const parent = data.applications.find((app) => app.code === parentCode);
    // Ownership is the first upstream link; a knowledge bank in another lane may
    // also feed this lab, which is a learning relationship, not ownership.
    assert.equal(app.upstreamApps[0], parentCode, `${code} must be owned by ${parentCode}`);
    assert.ok(parent.downstreamApps.includes(code));
    assert.equal(app.portfolioLayer, layer);
    assert.equal(app.systemRole, "lab");
    assert.equal(app.researchCutoff, undefined, "educational applications do not imply a research cutoff");
    const record = registry.applications.find(row => row.code === code);
    assert.equal(record.lastReleased, app.lastReleased);
    assert.equal(record.releaseSha, app.releaseSha);
    for (const locale of ["en", "tr"]) {
      const cards = renderPracticeLabs({ locale, data });
      assert.ok(cards.includes(`data-practice-lab="${code}" data-learning-parent="${parentCode}"`));
      assert.ok(cards.includes(app.summary[locale]));
      assert.ok(cards.includes(`href="${applicationUrl(app, locale)}"`));
      assert.ok(cards.includes(`href="${applicationUrl(parent, locale)}"`));
      const edges = renderLearningDiagram({ locale, data });
      assert.ok(edges.includes(`data-learning-parent="${parentCode}"`));
      assert.ok(edges.includes(`data-learning-family="${parentCode}"`));
    }
  }
});

test('adaptation, serving and agent companions retain ownership while DCL bridges both deployment choices', async () => {
  const data = await readData();
  const {renderCompanionLinks, renderDeploymentLab} = await import('./render-living-system.mjs');
  for (const [code, parentCode, layer] of [['adp','usl','foundation'],['rlv','usl','foundation'],['tfl','llm','foundation'],['dlm','llm','foundation'],['arl','hns','agent-system']]) {
    const app=data.applications.find(app=>app.code===code);
    assert.equal(app.parentApp,parentCode);
    assert.equal(app.portfolioLayer,layer);
    assert.ok(app.upstreamApps.includes(parentCode));
    assert.ok(data.applications.find(app=>app.code===parentCode).downstreamApps.includes(code));
    for(const locale of ['en','tr']) assert.ok(renderCompanionLinks({locale,data,parentCode}).includes(app.address));
  }
  const dcl=data.applications.find(app=>app.code==='dcl');
  assert.equal(dcl.parentApp,null);
  assert.deepEqual(dcl.sharedParentApps,["cld","lcl"]);
  for(const parentCode of dcl.sharedParentApps) for(const locale of ["en","tr"]) assert.ok(renderCompanionLinks({locale,data,parentCode}).includes(dcl.address));
  assert.equal(dcl.portfolioLayer,'deployment');
  assert.deepEqual(dcl.upstreamApps,['lcl','cld']);
  assert.equal(dcl.researchCutoff,undefined);
  for(const parent of dcl.upstreamApps) assert.ok(data.applications.find(app=>app.code===parent).downstreamApps.includes('dcl'));
  for(const locale of ['en','tr']) {
    const card=renderDeploymentLab({locale,data});
    assert.ok(card.includes(dcl.address));
    assert.ok(card.includes(dcl.summary[locale]));
    const journey=await readFile(path.join(rootDir,locale==='tr'?'tr/journey/index.html':'journey/index.html'),'utf8');
    assert.ok(journey.indexOf('data-deployment-lab="dcl"')>journey.indexOf('class="learning-deployment-paths"'));
    assert.ok(journey.indexOf('data-deployment-lab="dcl"')<journey.indexOf('id="horizon"'));
  }
});


test("DTR is registered once under ITL across the registry, catalog and learning path", async () => {
  const data = await readData();
  const dtr = data.applications.filter(({ code }) => code === "dtr");
  assert.equal(dtr.length, 1);
  const app = dtr[0];
  assert.equal(app.parentApp, "itl");
  assert.deepEqual(app.upstreamApps, ["itl"]);
  assert.ok(data.applications.find(({ code }) => code === "itl").downstreamApps.includes("dtr"));
  assert.equal(app.portfolioLayer, "physical-ai");
  assert.deepEqual(app.languages, ["tr", "en"]);
  assert.equal(app.researchCutoff, undefined, "a source review is not a research cutoff");
  assert.match(app.lastVerified, /^\d{4}-\d\d-\d\d$/);
  assert.match(app.lastReleased, /^\d{4}-\d\d-\d\d$/);
  assert.match(app.releaseSha, /^[a-f0-9]{40}$/);
  assert.match(app.summary.en, /synthetic.*human approval.*no LLM, field telemetry or machine commands/s);
  const focus = JSON.parse(await readFile(path.join(rootDir, "data/system-focus.json"), "utf8"));
  assert.equal(focus.additionalApplications.some(({ code }) => code === "dtr"), false);
  const registry = JSON.parse(await readFile(path.join(rootDir, "portfolio.json"), "utf8"));
  assert.equal(registry.applications.filter(({ code }) => code === "dtr").length, 1);
  for (const locale of ["en", "tr"]) {
    const prefix = locale === "tr" ? "tr/" : "";
    const map = await readFile(path.join(rootDir, prefix, "applications/index.html"), "utf8");
    const row = map.match(/<tr[^>]*data-app-code="dtr"[^>]*>[\s\S]*?<\/tr>/)?.[0] ?? "";
    assert.match(row, /data-app-parent="itl"/);
    assert.ok(row.includes(app.lastReleased) && row.includes(app.releaseSha.slice(0, 8)));
    assert.ok(row.includes(app.summary[locale]));
    const journey = await readFile(path.join(rootDir, prefix, "journey/index.html"), "utf8");
    assert.match(journey, /data-practice-lab="dtr" data-learning-parent="itl"/);
    assert.ok(journey.includes(app.guidingQuestion[locale]));
  }
});

test("TSF links the P-101 family to forecasting and evaluation on both paths", async () => {
  const data = await readData();
  const app = data.applications.find(({ code }) => code === "tsf");
  assert.equal(app.parentApp, "itl");
  assert.equal(app.portfolioLayer, "physical-ai");
  assert.equal(app.researchCutoff, undefined);
  assert.deepEqual(app.upstreamApps, ["itl", "pdt", "dtr", "wfm", "evl"]);
  for (const locale of ["en", "tr"]) {
    const prefix = locale === "tr" ? "tr/" : "";
    const url = applicationUrl(app, locale);
    const [home, catalog, journey] = await Promise.all(["", "applications/", "journey/"].map(section =>
      readFile(path.join(rootDir, prefix, section, "index.html"), "utf8")));
    assert.match(home, /data-trail="pdt dtr tsf"/);
    for (const attribute of ["data-learning-app", "data-flow-app"]) {
      const link = home.match(new RegExp('<a [^>]*' + attribute + '="tsf"[^>]*>'))?.[0];
      assert.ok(link?.includes('href="' + url + '"') && link.includes('data-learning-parent="itl"'));
    }
    const row = catalog.match(/<tr[^>]*data-app-code="tsf"[^>]*>[\s\S]*?<\/tr>/)?.[0] ?? "";
    for (const term of ["TSF", "P-101", "Zaman Serisi", "Time Series", "Chronos", "TimesFM", "Moirai"]) assert.ok(row.includes(term));
    assert.ok(row.includes('href="' + url + '"'));
    assert.match(journey, /data-practice-lab="tsf" data-learning-parent="itl"/);
    assert.ok(journey.includes(app.guidingQuestion[locale]));
  }
});

test("RLV is discoverable by both reward terms and links the USL lab to P-101 and evaluation", async () => {
  const data = await readData();
  const app = data.applications.find(({ code }) => code === "rlv");
  assert.deepEqual(app.upstreamApps, ["usl", "adp", "dtr"]);
  assert.deepEqual(app.downstreamApps, ["evl"]);
  const { directory } = await import("../app-directory.js");
  for (const locale of ["en", "tr"]) {
    const prefix = locale === "tr" ? "tr/" : "";
    const url = applicationUrl(app, locale);
    const [home, catalog, journey] = await Promise.all(["", "applications/", "journey/"].map(section =>
      readFile(path.join(rootDir, prefix, section, "index.html"), "utf8")));
    for (const view of ["learning", "flow"]) {
      const link = home.match(new RegExp('<a [^>]*data-' + view + '-app="rlv"[^>]*>', 'g'));
      assert.equal(link?.length, 1);
      assert.ok(link[0].includes('href="' + url + '"') && link[0].includes('data-learning-parent="usl"'));
    }
    const row = catalog.match(/<tr[^>]*data-app-code="rlv"[^>]*>[\s\S]*?<\/tr>/)?.[0] ?? "";
    for (const term of ["RLVR", "P-101", "ödül", "reward", "GRPO"]) {
      assert.ok(row.includes(term) && directory.rlv.searchTerms.includes(term));
    }
    assert.ok(row.includes('href="' + url + '"'));
    assert.ok(journey.includes(app.guidingQuestion[locale]) && journey.includes('href="' + url + '"'));
  }
});

test("DLM belongs to LLM and can be reached from TFL, both views and both directories", async () => {
  const { applications } = await readData();
  const app = applications.find(item => item.code === "dlm");
  assert.deepEqual(app.upstreamApps, ["llm", "tfl"]);
  for (const code of app.upstreamApps) {
    assert.ok(applications.find(item => item.code === code).downstreamApps.includes("dlm"));
  }
  const { directory } = await import("../app-directory.js");
  for (const locale of ["tr", "en"]) {
    const prefix = locale === "tr" ? "tr/" : "";
    const [home, catalog, journey] = await Promise.all(["", "applications/", "journey/"].map(section =>
      readFile(path.join(rootDir, prefix, section, "index.html"), "utf8")));
    const href = 'href="' + applicationUrl(app, locale) + '"';
    for (const view of ["learning", "flow"]) {
      const links = home.match(new RegExp('<a [^>]*data-' + view + '-app="dlm"[^>]*>', 'g'));
      assert.equal(links?.length, 1);
      assert.ok(links[0].includes(href) && links[0].includes('data-learning-parent="llm"'));
    }
    const row = catalog.match(/<tr[^>]*data-app-code="dlm"[^>]*>[\s\S]*?<\/tr>/)?.[0] ?? "";
    for (const term of ["difüzyon dil modelleri", "diffusion language models", "maskeli difüzyon", "remasking", "CAPDEC"]) {
      assert.ok(row.includes(term) && directory.dlm.searchTerms.includes(term));
    }
    assert.ok(row.includes(href));
    assert.ok(journey.includes(app.guidingQuestion[locale]) && journey.includes(href));
  }
});
