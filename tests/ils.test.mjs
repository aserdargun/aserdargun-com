import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateCatalog } from "@aserdargun/lab-core";
import {
  manifest,
  experiments,
  guidedLesson,
  initialRoute,
} from "../src/ils/catalog.ts";
import concepts from "../src/ils/concepts.json" with { type: "json" };
import { conditions, evidenceStandards } from "../src/data.ts";
test("ILS condition studies preserve authored explanations and synthetic evidence", () => {
  assert.deepEqual(
    validateCatalog(
      manifest,
      experiments,
      [guidedLesson],
      concepts.map((c) => c.id),
    ),
    [],
  );
  assert.deepEqual(
    experiments.map((e) => e.id),
    Object.keys(conditions),
  );
  assert.deepEqual(
    guidedLesson.steps.map((s) => s.explanation.en),
    Object.values(conditions).map((c) =>
      [c.physical, c.signal, c.interpretation].join("\n\n"),
    ),
  );
  assert.equal(manifest.evidence[0].kind, "simulated");
});
// lab.manifest.json is copied into dist/ and consumed by the learning graph, so
// its experiment routes are a published URL contract. The catalog derives its
// experiments from src/data.ts and never reads manifest.experiments, and an
// unknown `?condition=` silently falls back to "normal" instead of failing. A
// condition added to data.ts therefore stops being advertised, and a condition
// removed from data.ts keeps advertising a route that quietly opens the wrong
// study. Both would pass every other check here.
test("published manifest routes describe exactly the conditions the exhibit implements", () => {
  const authored = Object.keys(conditions);
  assert.deepEqual(
    manifest.experiments.map((e) => e.id),
    authored,
    "the manifest must advertise every authored condition, in order",
  );
  assert.deepEqual(
    manifest.experiments.map((e) => e.route),
    authored.map((id) => `/?condition=${id}`),
    "each advertised route must address the condition it names",
  );
  for (const entry of manifest.experiments) {
    const derived = experiments.find((e) => e.id === entry.id);
    assert.ok(derived, `${entry.id} is advertised but not implemented`);
    assert.equal(derived.config.condition, entry.id);
    assert.deepEqual(entry.title, derived.title);
  }
});

test("the published lesson route opens the guided lesson it advertises", () => {
  // The lesson route is a published URL: lab-core hands it to the learning
  // graph, and the README prints it. Nothing reads the route back, so a typo
  // in `?lesson=` or `#` would publish a dead link that opens the exhibit with
  // the guided lesson closed, and every other check here would still pass.
  const app = readFileSync(new URL("../src/App.tsx", import.meta.url), "utf8");
  const lessons = manifest.lessons ?? [];
  assert.ok(lessons.length > 0, "the manifest must publish at least one lesson route");

  for (const lesson of lessons) {
    const url = new URL(lesson.route, "https://pdt.aserdargun.com/");
    assert.equal(
      url.searchParams.get("lesson"),
      guidedLesson.id,
      `${lesson.id} must route to the guided lesson the app opens`,
    );
    assert.equal(
      initialRoute(url.search).lesson,
      true,
      `${lesson.id} must resolve to an open guided lesson`,
    );
    assert.equal(url.hash.slice(1), "condition-study");
    assert.match(
      app,
      new RegExp(`id="${url.hash.slice(1)}"`),
      `${lesson.id} points at a section the exhibit does not render`,
    );
  }
});

test("only authored conditions and views can initialize the exhibit", () => {
  assert.equal(
    initialRoute("?condition=bearing&view=cutaway").condition,
    "bearing",
  );
  assert.equal(
    initialRoute("?condition=constructor&view=prototype&ils=bad").condition,
    "normal",
  );
  assert.equal(
    initialRoute("?condition=constructor&view=prototype&ils=bad").view,
    "assembly",
  );
});

test("Turkish lessons retain every authored physical change, observation and interpretation", async () => {
  const { exhibitContent } = await import("../src/data.ts");
  const tr = exhibitContent("tr");
  for (const experiment of experiments) {
    const c = tr.conditions[experiment.id];
    assert.equal(experiment.description.tr, c.physical);
    assert.equal(experiment.observations[0].explanation.tr, c.signal);
    assert.equal(experiment.learningObjectives[0].tr, c.interpretation);
    assert.equal(
      guidedLesson.steps.find((s) => s.id === experiment.id).explanation.tr,
      [c.physical, c.signal, c.interpretation].join("\n\n"),
    );
  }
  assert.deepEqual(
    tr.sensors.map((s) => [s.id, s.component, s.point]),
    exhibitContent("en").sensors.map((s) => [s.id, s.component, s.point]),
  );
  for (const item of [...tr.components, ...tr.sensors])
    assert.ok(item.name && (item.detail || item.description));
  assert.equal(
    initialRoute("?lang=tr&condition=restriction&view=sensors").locale,
    "tr",
  );
});

// LocalizedText.tr is optional in the manifest schema, and the shell falls back
// to English with `value[locale] ?? value.en`. A record published without
// Turkish therefore degrades the Turkish page silently: no schema, type check
// or render assertion reports it.
function localizedText(value, path = "$", found = []) {
  if (Array.isArray(value)) {
    value.forEach((item, index) =>
      localizedText(item, `${path}[${index}]`, found),
    );
  } else if (value && typeof value === "object") {
    if (typeof value.en === "string") found.push({ path, value });
    for (const [key, child] of Object.entries(value))
      localizedText(child, `${path}.${key}`, found);
  }
  return found;
}

test("Every published bilingual record carries authored Turkish text", () => {
  const manifestText = localizedText(manifest);
  // Guard against a walker that silently stops finding records.
  assert.ok(
    manifestText.some(({ path }) => path === "$.evidencePolicy.summary"),
    "the walk must reach the evidence policy summary",
  );
  // The concept vocabulary ships as bare ids in the bundle and carries its only
  // human-readable text here, so it is bilingual content in its own right even
  // though no surface renders a label yet. It is the one authored dataset the
  // walk above did not reach, and it has the same optional-`tr` shape.
  const conceptText = localizedText(concepts, "$.concepts");
  assert.equal(
    conceptText.length,
    concepts.length,
    "the walk must reach every concept label",
  );
  for (const { path, value } of [
    ...manifestText,
    ...localizedText(evidenceStandards, "$.evidenceStandards"),
    ...conceptText,
  ])
    assert.ok(
      typeof value.tr === "string" && value.tr.trim().length > 0,
      `${path} has no Turkish text`,
    );
});
