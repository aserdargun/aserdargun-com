import { systemFocusApplications } from "./system-focus.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const read = (file) => readFile(new URL(`../${file}`, import.meta.url), "utf8");

for (const locale of ["en", "tr"]) {
  const root = locale === "tr" ? "tr/" : "";
  test(`${locale}: the homepage, About, and Application Map have distinct responsibilities`, async () => {
    const [home, about, applications, data, journey] = await Promise.all([
      read(`${root}index.html`), read(`${root}about/index.html`),
      read(`${root}applications/index.html`), read("data/living-system.json").then(JSON.parse), read(`${root}journey/index.html`),
    ]);
    assert.match(home, /<main[^>]*>\s*<!-- GENERATED:system-focus:start -->\s*<section class="system-focus"/);
    assert.match(home, /<h1[^>]*>[^<]+<\/h1>/);
    assert.doesNotMatch(home, /class="(?:journey-shell|app-map|section section-about)"/);
    assert.doesNotMatch(home, /class="(?:learning-study|learning-flow|learning-horizon)"/);
    assert.equal((journey.match(/class="learning-stage-label"/g) ?? []).length, 6);
    assert.ok(journey.includes('id="horizon"'));
    assert.ok(!home.includes(`href="/${root}journey/"`));
    assert.equal((about.match(/data-timeline-step /g) ?? []).length, 8);
    for (const id of ["journey", "about", "approach"]) assert.ok(about.includes(`id="${id}"`));
    assert.doesNotMatch(about, /class="(?:learning-system|app-map)"/);
    assert.equal((applications.match(/data-app-code=/g) ?? []).length, systemFocusApplications(data.applications).length);
    assert.doesNotMatch(applications, /class="(?:journey-shell|learning-system)"/);
    for (const html of [home, about, applications]) {
      assert.ok(html.includes(`href="/${root}applications/"`));
      assert.ok(html.includes(`href="/${root}about/"`));
    }
  });

  test(`${locale}: routed metadata and agent discovery identify the author and correct language pair`, async () => {
    for (const page of ["about", "applications", "journey"]) {
      const html = await read(`${root}${page}/index.html`);
      const url = `https://aserdargun.com/${root}${page}/`;
      assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
      for (const prefix of ["", "tr/"]) {
        assert.ok(html.includes(`href="/${prefix}${page}/" lang=`));
        assert.ok(html.includes(`href="https://aserdargun.com/${prefix}${page}/"`));
      }
      const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
      assert.equal(schema.url, url);
      assert.equal(schema["@type"], page === "about" ? "Person" : page === "journey" ? "WebPage" : "CollectionPage");
      assert.ok(html.includes('href="/llms.txt"'));
    }
    const home = await read(`${root}index.html`);
    const schema = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.equal(schema.name, "AI Learning System · Serdar Gündoğdu");
    assert.equal(schema.creator["@id"], "https://aserdargun.com/about/#person");
  });
}

test("legacy homepage fragments retain deep links without redirecting new routes", async () => {
  const source = await read("scripts.js");
  for (const root of ["/", "/tr/"]) {
    for (const hash of ["#about", "#approach", "#journey", "#journey-stage-01", "#apps", "#learning", "#horizon"]) {
      const redirects = [];
      const context = {
        window: { location: { pathname: root, hash, replace: (url) => redirects.push(url) } },
        document: { documentElement: { classList: { add() {} } }, addEventListener() {} },
      };
      vm.runInNewContext(source, context);
      assert.deepEqual(redirects, hash === "#apps" ? [`${root}applications/`]
        : hash === "#horizon" ? [`${root}journey/#horizon`] : hash === "#learning" ? [] : [`${root}about/${hash}`]);
      context.window.location.pathname = `${root}about/`;
      redirects.length = 0;
      vm.runInNewContext(source, { ...context });
      assert.deepEqual(redirects, []);
    }
  }
});

test("legacy fragments also redirect when only the hash changes in an already-open homepage", async () => {
  const source = await read("scripts.js");
  const redirects = [];
  const listeners = new Map();
  const context = {
    window: {
      location: { pathname: "/tr/", hash: "", replace: (url) => redirects.push(url) },
      addEventListener: (name, callback) => listeners.set(name, callback),
    },
    document: { documentElement: { classList: { add() {} } }, addEventListener() {} },
  };
  vm.runInNewContext(source, context);
  assert.deepEqual(redirects, []);
  context.window.location.hash = "#journey-stage-01";
  listeners.get("hashchange")();
  assert.deepEqual(redirects, ["/tr/about/#journey-stage-01"]);
  context.window.location.hash = "#learning";
  listeners.get("hashchange")();
  assert.equal(redirects.length, 1);
});

for (const root of ["", "tr/"]) {
  const locale = root ? "tr" : "en";
  test(`${locale}: the FDE introduction leads into three working projects and the full map`, async () => {
    const home = await read(`${root}index.html`);
    const intro = home.split("<!-- GENERATED:system-focus:end -->")[0];
    assert.match(intro, /<h1[^>]*>Forward-deployed\s+AI Engineer\.<\/h1>/);
    assert.ok(intro.includes(`href="/${root}about/"`));
    assert.ok(intro.includes('href="#work"'));
    const projects = [...home.matchAll(/class="project-link" href="([^"]+)"/g)].map(match => new URL(match[1]));
    assert.deepEqual(projects.map(link => link.pathname.split("/")[1]), ["pdt", "gex", "hex"]);
    assert.ok(projects.every(link => link.protocol === "https:" && (link.searchParams.get("lang") || "en") === locale));
    assert.ok(home.indexOf('id="work"') < home.indexOf('id="learning"'));
    const about = await read(`${root}about/index.html`);
    assert.match(about, /class="field-title"[^>]*>Forward-deployed AI Engineer \(FDE\)/);
    assert.ok(about.indexOf('class="field-title"') < about.indexOf('id="journey"'));
    assert.equal((about.match(/<figure data-scene(?: hidden)?>/g) || []).length, 3);
    assert.equal((about.match(/<p data-scene-text(?: hidden)?>/g) || []).length, 3);
    for (const [, id] of about.matchAll(/href="#(journey-stage-\d+)"/g)) {
      assert.ok(about.includes(`id="${id}" data-timeline-step`));
    }
  });

  test(`${locale}: the bearing example keeps the same signal and stops when the load record ends`, async () => {
    const about = await read(`${root}about/index.html`);
    const css = await read("styles.css");
    assert.ok(about.includes(root ? "Sentetik örnek" : "Simulated example"));
    const signal = about.match(/class="chart-signal" points="([^"]+)"/)[1].split(" ");
    assert.equal(signal.length, 25);
    const curves = [...about.matchAll(/class="chart-expected" data-case="(\w+)" points="([^"]+)"/g)];
    assert.equal(curves.length, 3);
    for (const [, id, points] of curves) {
      assert.ok(about.includes(`name="load" value="${id}"`));
      assert.ok(about.includes(`<p data-case="${id}">`));
      assert.ok(css.includes(`:has([value="${id}"]:checked) [data-case="${id}"]`));
      const expected = points.split(" ");
      assert.equal(expected.length, id === "unknown" ? 13 : signal.length);
      if (id === "unknown") continue;
      const diff = (Number(expected.at(-1).split(",")[1]) - Number(signal.at(-1).split(",")[1])) / 9;
      assert.equal(diff, id === "steady" ? 8 : 1);
      assert.ok(about.split(`<p data-case="${id}">`)[1].split("</strong>")[0].includes(`${diff} °C`));
    }
  });
}

test("About arrows wrap in both directions and keep the caption and story aligned", async () => {
  const scenes = [false, true, true].map(hidden => ({ hidden }));
  const notes = scenes.map(item => ({ ...item }));
  let click;
  const controls = { hidden: true, addEventListener(type, handler) { if (type === "click") click = handler; } };
  const story = {
    querySelector: () => controls,
    querySelectorAll: selector => selector === "[data-scene]" ? scenes : notes,
  };
  const context = { document: {
    documentElement: { classList: { add() {} } }, addEventListener() {},
    querySelector: selector => selector === "[data-field-story]" ? story : null,
  } };
  vm.runInNewContext(await read("scripts.js"), context);
  context.initializeFieldStory();
  assert.equal(controls.hidden, false);
  for (const [sceneStep, active] of [["-1", 2], ["1", 0], ["1", 1], ["1", 2], ["1", 0]]) {
    click({ target: { closest: () => ({ dataset: { sceneStep } }) } });
    for (const items of [scenes, notes]) {
      assert.deepEqual(items.map(item => item.hidden), [0, 1, 2].map(i => i !== active));
    }
  }
});
