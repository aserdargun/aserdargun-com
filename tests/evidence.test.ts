import { expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { scenarios, documents, task, tools } from "../src/core/scenarios";
import { createRun, runUntilStop } from "../src/core/runtime";
import {
  chapters,
  checkNames,
  lenses,
  statuses,
  zoneLenses,
  zoneNames,
} from "../src/lessons/content";
import { chapterCoverage, coverageCopy } from "../src/lessons/coverage";
import {
  boundaryDetail,
  boundaryStatement,
  evidenceSources,
  reviewCopy,
  reviewSurface,
  sourceListCopy,
} from "../src/lessons/evidence";

const locales = ["en", "tr"] as const;
// Terms with no Turkish spelling. `Model` is the runtime zone label rendered by
// RuntimeView, RuntimeWorld and Inspector, and the same word is correct in both
// locales. It is still checked for presence and non-emptiness, and the assertion
// below fails if it ever disappears, so the exemption cannot outlive its term.
const sameInBothLocales = new Set(["Model"]);
// Every user-visible string in these modules is a Copy, so both locales must be
// present and non-empty. A missing Turkish string is a defect, not a fallback.
// The assertion body takes the label separately. `bilingual` keeps a single
// parameter so it can be passed straight to forEach, where a second positional
// parameter would receive the array index and be used as the failure label.
const assertBilingual = (value: unknown, label: string) => {
  for (const locale of locales)
    expect(typeof (value as Record<string, unknown>)[locale], `${label} ${locale}`).toBe(
      "string",
    );
  for (const locale of locales)
    expect(
      (value as Record<string, string>)[locale].trim(),
      `${label} ${locale}`,
    ).not.toBe("");
  const en = (value as Record<string, string>).en.trim();
  if (!sameInBothLocales.has(en))
    expect(en, `${label} shipped as its own translation`).not.toBe(
      (value as Record<string, string>).tr.trim(),
    );
};

const bilingual = (value: unknown) => assertBilingual(value, "copy");

// The guide copy below is checked directly. The runtime surfaces are walked
// instead of enumerated, because a scenario, lens, zone, status or check is
// added to the app by adding an entry to these collections; a hand-maintained
// list of them would fall behind silently.
const isCopy = (value: unknown): value is Record<(typeof locales)[number], string> =>
  value !== null &&
  typeof value === "object" &&
  locales.every((locale) => typeof (value as Record<string, unknown>)[locale] === "string");

function collectCopies(value: unknown, path = "$", found: [string, Record<string, string>][] = []) {
  if (isCopy(value)) found.push([path, value]);
  else if (Array.isArray(value))
    value.forEach((item, index) => collectCopies(item, `${path}[${index}]`, found));
  else if (value && typeof value === "object")
    for (const [key, child] of Object.entries(value))
      collectCopies(child, `${path}.${key}`, found);
  return found;
}

it("maps every guide chapter to scenarios that exist", () => {
  expect(chapterCoverage).toHaveLength(chapters.length);
  const ids = new Set(scenarios.map((s) => s.id));
  const mapped = chapterCoverage.flatMap((c) => c.scenarioIds);
  // A chapter without a scenario leaves the guide unconnectable.
  chapterCoverage.forEach((entry) => {
    expect(entry.scenarioIds.length, `chapter ${entry.chapter}`).toBeGreaterThan(0);
    entry.scenarioIds.forEach((id) => expect(ids.has(id), id).toBe(true));
    bilingual(entry.lookFor);
  });
  // No invented scenario, and no scenario left undemonstrated. A scenario may
  // serve several chapters; it may not be unconnected to the guide entirely.
  expect(new Set(mapped)).toEqual(ids);
  expect(chapterCoverage.map((c) => c.chapter)).toEqual(
    chapters.map((_, i) => i),
  );
});

it("keeps the coverage copy bilingual", () => {
  Object.values(coverageCopy).forEach(bilingual);
});

it("keeps every rendered runtime string bilingual", () => {
  // The scenario, lens, zone, status, check, tool and document surfaces are what
  // the run actually renders: App renders scenario.description and scenario.lesson,
  // Inspector and RuntimeView render zoneNames and statuses. The guide assertions
  // above never reach them, so a missing Turkish string on a scenario title or a
  // zone label would render as undefined on the Turkish page with every other
  // test still green.
  const surfaces: [string, unknown][] = [
    ["scenarios", scenarios],
    ["documents", documents],
    ["task", task],
    ["tools", tools],
    ["lenses", lenses],
    ["zoneNames", zoneNames],
    ["statuses", statuses],
    ["checkNames", checkNames],
    ["chapters", chapters],
  ];
  const found = surfaces.flatMap(([name, value]) => collectCopies(value, `$.${name}`));

  // A walker that silently stops reaching content would pass by finding nothing.
  // These are the counts measured when the guard was written; they are floors, so
  // adding a scenario or lens cannot quietly drop a surface back out of the walk.
  expect(Object.fromEntries(surfaces.map(([name]) => [name, found.filter(([path]) => path.startsWith(`$.${name}`)).length]))).toMatchObject({
    scenarios: 72,
    documents: 5,
    task: 1,
    tools: 12,
    lenses: 12,
    zoneNames: 11,
    statuses: 7,
    checkNames: 4,
    chapters: 36,
  });
  expect(found.length).toBeGreaterThanOrEqual(160);

  for (const [path, value] of found) assertBilingual(value, path);

  // A listed term is only exempt while it is genuinely present in this surface;
  // a renamed or removed term must not leave a stale exemption behind.
  for (const term of sameInBothLocales) {
    expect(
      found.some(([, value]) => value.en.trim() === term),
      `${term} is exempted but no longer present`,
    ).toBe(true);
  }
});

/* Every guard above walks static module data. The trace copy a run actually
   emits is built at call time - event titles and details in core/runtime.ts and
   check labels and explanations in core/evaluation.ts, plus core/security.ts -
   so none of it was reachable: docs/TRACE-FORMAT.md:5 requires a bilingual
   title and detail on every event, and Timeline renders e.title[lang] with no
   fallback. txt() enforces the arity, not the translation, so an English
   sentence shipped as its own Turkish half, or an empty one, passed the gate.
   Every scenario is walked because the copy is scenario-dependent, including
   the retry, budget and handoff paths that never occur in the revenue run. */
it("keeps the copy a run actually produces bilingual", () => {
  const walks: [string, unknown][] = [];
  for (const { id } of scenarios) {
    const run = runUntilStop(createRun(id));
    walks.push(
      [`$.${id}.events`, run.events],
      [`$.${id}.verification`, run.verification],
    );
  }
  const found = walks.flatMap(([name, value]) => collectCopies(value, name));
  for (const [path, value] of found) assertBilingual(value, path);

  // A walker that silently stopped reaching content would pass by finding
  // nothing. These floors are measured from the current scenarios (1144 copies
  // in total: 316 titles, 449 details, 133 labels) and held just below, so
  // adding a scenario cannot quietly drop run output out of the walk.
  expect(found.length).toBeGreaterThanOrEqual(1000);
  expect(found.filter(([path]) => path.endsWith(".title")).length).toBeGreaterThanOrEqual(280);
  expect(found.filter(([path]) => path.endsWith(".detail")).length).toBeGreaterThanOrEqual(400);
  expect(found.filter(([path]) => path.endsWith(".label")).length).toBeGreaterThanOrEqual(120);

  // The obligation in docs/TRACE-FORMAT.md is per event, not per run, so state
  // it directly rather than relying only on the walker having reached them.
  for (const { id } of scenarios) {
    for (const event of runUntilStop(createRun(id)).events) {
      const at = `${id}/${event.type}`;
      for (const key of ["title", "detail"] as const)
        assertBilingual(event[key], `${at}/${key}`);
    }
  }
});

it("does not ship an English sentence as its own Turkish copy", () => {
  // SameInBothLocales covers codes and the zone label only. A full sentence in
  // both locales is an untranslated string, whatever its length.
  const surfaces: [string, unknown][] = [
    ["scenarios", scenarios],
    ["documents", documents],
    ["task", task],
    ["tools", tools],
    ["lenses", lenses],
    ["zoneNames", zoneNames],
    ["statuses", statuses],
    ["checkNames", checkNames],
    ["chapters", chapters],
    ["coverageCopy", coverageCopy],
  ];
  const duplicated = surfaces
    .flatMap(([name, value]) => collectCopies(value, `$.${name}`))
    .filter(
      ([, value]) =>
        value.en.trim() === value.tr.trim() &&
        !sameInBothLocales.has(value.en.trim()) &&
        value.en.trim().length > 0,
    )
    .map(([path, value]) => `${path}: ${value.en.trim()}`);
  expect(duplicated).toEqual([]);
});

it("cites only reachable primary sources and states their limits", () => {
  expect(evidenceSources.length).toBeGreaterThanOrEqual(1);
  for (const source of evidenceSources) {
    expect(source.url, source.id).toMatch(/^https:\/\//);
    expect(source.url, source.id).not.toMatch(/aserdargun|w3\.org/);
    bilingual(source.claim);
    bilingual(source.supports);
    // A citation without a stated limit would imply certification.
    bilingual(source.doesNotSupport);
  }
  expect(new Set(evidenceSources.map((s) => s.id)).size).toBe(
    evidenceSources.length,
  );
  expect(new Set(evidenceSources.map((s) => s.url)).size).toBe(
    evidenceSources.length,
  );
});

it("dates the review surface from evidence the repository can show", () => {
  // Only two dates are allowed, and both are traceable: the link check was run
  // against these URLs, the runtime record is dated in docs/QA.md.
  expect(reviewSurface.linkCheckDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(reviewSurface.runtimeRecordDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(reviewSurface.notVerified.length).toBeGreaterThanOrEqual(3);
  reviewSurface.notVerified.forEach(bilingual);
  bilingual(reviewSurface.scope);
  Object.values(reviewCopy).forEach(bilingual);
  sourceListCopy.unsupported.forEach(bilingual);
  bilingual(sourceListCopy.lead);
});

it("states the simulation boundary in both locales", () => {
  bilingual(boundaryStatement);
  bilingual(boundaryDetail);
  expect(boundaryStatement.en).not.toMatch(/certif|guarantee/i);
  expect(boundaryStatement.tr).not.toMatch(/onayl|garanti/i);
});

it("counts the guide from the guide itself", () => {
  // The interface used to spell the guide's structure out: "12" in the
  // counter, "11" in the last-chapter guard and a chain of chapter-number
  // comparisons that chose the lens. Nothing held any of it to the guide,
  // and the chapter index is read in the render body, so a thirteenth chapter
  // left the next button enabled on the last page and took the whole
  // application down rather than the dialog.
  const source = readFileSync(
    join(import.meta.dirname, "..", "src", "App.tsx"),
    "utf8",
  );
  const counter = source.slice(source.indexOf('className="chapter-count"'));
  expect(counter.slice(0, counter.indexOf("</span>"))).toContain(
    "chapters.length",
  );
  expect(source).toContain("disabled={chapter === chapters.length - 1}");
  // The lens comes from the zone the chapter is about.
  expect(source).toContain("zoneLenses[chapters[chapter].zone]");
  expect(source).not.toMatch(/setLens\(\s*chapter ===/);
  // An index that left the published list must not take the page down.
  expect(source).toContain("chapters[chapter]?.zone");
});

it("inspects each chapter through the lens its zone declares", () => {
  // The zone says what a chapter is about; the lens is how the run is
  // inspected to see it.
  expect(zoneLenses.context).toBe("ctx");
  expect(zoneLenses.authority).toBe("sec");
  expect(zoneLenses.approval).toBe("sec");
  expect(zoneLenses.verify).toBe("evl");
  expect(zoneLenses.evaluate).toBe("evl");
  for (const zone of [
    "intent",
    "model",
    "router",
    "sandbox",
    "world",
    "audit",
  ] as const)
    expect(zoneLenses[zone], zone).toBe("hns");
  // Every chapter the guide publishes reads a lens.
  for (const chapter of chapters)
    expect(zoneLenses[chapter.zone], chapter.title.en).toBeDefined();
});
