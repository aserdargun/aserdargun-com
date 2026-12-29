import { expect, it } from "vitest";
import manifest from "../lab.manifest.json";
import { lenses } from "../src/lessons/content";
import { learningPaths, learningUrl, portfolioUrl } from "../src/lessons/ecosystem";

/* The rendered learning surface is the part of the app that sends a reader to
   another laboratory, and nothing checked it:
   - src/lessons/ecosystem.ts is imported by App.tsx, LearningPaths.tsx and
     Inspector.tsx, but no test imported it at all, so its eight Copy objects
     (four titles, four descriptions) were outside every bilingual guard;
   - learningUrl() reads lab.manifest.json and throws for an unknown id, so a
     manifest edit that dropped a destination would blank the page at render
     time rather than fail a gate;
   - a destination without `localizedUrls` silently falls back to its
     non-localized URL, so deleting the Turkish variant of a lens link would
     send a Turkish reader to an English page and nothing would fail.

   The manifest is the record that owns those URLs, so the guard is written
   against the manifest and the call sites, not against a hand-maintained list
   of links that would fall behind silently. */

const locales = ["en", "tr"] as const;

const references = [
  ...manifest.related.theory,
  ...manifest.related.labs,
] as {
  id: string;
  url: string;
  localizedUrls?: Partial<Record<(typeof locales)[number], string>>;
}[];

/** Destinations whose own application carries the language control. ARL links
 * to that application's root and lets it pick the language, so a missing
 * `localizedUrls` entry is intentional for these and only these. */
const ownLanguageControl = new Set(["mem", "dpl", "cul"]);

/** Every destination ARL can link to, collected from the sources that call
 * learningUrl(): the lens list (Inspector "Learn the theory" and the App
 * lens list), the two explicit serving and hardware links, and the learning
 * path cards. */
const reachable = [
  ...Object.keys(lenses),
  "tfl",
  "gex",
  ...learningPaths.map((path) => path.id),
];

it("reaches every destination it links to, without throwing at render time", () => {
  // A floor, so a broken collector cannot pass by finding nothing at all.
  expect(reachable.length).toBeGreaterThanOrEqual(10);
  expect(learningPaths.length).toBeGreaterThanOrEqual(4);
  expect(new Set(reachable).size).toBe(reachable.length);

  for (const id of reachable) {
    for (const locale of locales) {
      const url = learningUrl(id, locale);
      expect(url, `${id}/${locale}`).toMatch(/^https:\/\//);
      expect(() => new URL(url), `${id}/${locale}`).not.toThrow();
    }
  }
});

it("localizes every destination, or declares that the application owns the language", () => {
  for (const id of reachable) {
    const reference = references.find((item) => item.id === id);
    expect(reference, `${id} is not in the manifest`).toBeDefined();
    if (!reference) continue;

    if (reference.localizedUrls) {
      for (const locale of locales) {
        const localized = reference.localizedUrls[locale];
        expect(localized, `${id} has no ${locale} URL`).toBeTruthy();
        expect(localized, `${id}/${locale}`).toMatch(/^https:\/\//);
        // The localized URL must address the same application as the canonical
        // one: a copy-paste between siblings would still look like a valid URL.
        expect(new URL(localized!).host, `${id}/${locale}`).toBe(
          new URL(reference.url).host,
        );
      }
      expect(learningUrl(id, "tr"), `${id}/tr`).not.toBe(reference.url);
      expect(learningUrl(id, "en"), `${id}/en`).not.toBe(reference.url);
    } else {
      // A missing localized URL is only acceptable for an application that
      // carries its own language control, and only as its root.
      expect(
        ownLanguageControl.has(id),
        `${id} has no localized URL and is not declared as owning its language`,
      ).toBe(true);
      expect(learningUrl(id, "tr"), `${id}/tr`).toBe(reference.url);
      expect(new URL(reference.url).pathname, id).toBe("/");
    }
  }
});

it("keeps the declared own-language destinations honest and reachable", () => {
  // An allowlist that grows by habit stops being a guard: every entry must
  // still be reachable, and every reachable destination without a localized
  // URL must still be on the list.
  for (const id of ownLanguageControl) {
    expect(reachable, `${id} is exempted but no longer linked`).toContain(id);
    expect(
      references.find((item) => item.id === id)?.localizedUrls,
      `${id} now has a localized URL and no longer needs the exemption`,
    ).toBeUndefined();
  }
  for (const id of reachable)
    if (!references.find((item) => item.id === id)?.localizedUrls)
      expect(ownLanguageControl.has(id), `${id} is missing an exemption`).toBe(
        true,
      );
});

it("gives every manifest destination a unique id", () => {
  // A duplicated id is resolved by the first match, so a corrected entry
  // further down the list would be shadowed instead of used.
  const ids = references.map((item) => item.id);
  expect(new Set(ids).size).toBe(ids.length);
});

it("keeps the learning path copy bilingual", () => {
  for (const path of learningPaths) {
    for (const locale of locales) {
      expect(path.title[locale].trim(), `${path.id}.title ${locale}`).not.toBe(
        "",
      );
      expect(
        path.description[locale].trim(),
        `${path.id}.description ${locale}`,
      ).not.toBe("");
    }
    // A path card that ships its English text as its own Turkish translation
    // is untranslated copy, whatever its length.
    expect(path.title.en.trim(), `${path.id}.title`).not.toBe(
      path.title.tr.trim(),
    );
    expect(path.description.en.trim(), `${path.id}.description`).not.toBe(
      path.description.tr.trim(),
    );
  }
});

it("keeps the portfolio link on the reader's locale", () => {
  expect(portfolioUrl("tr")).toBe("https://aserdargun.com/tr/");
  expect(portfolioUrl("en")).toBe("https://aserdargun.com/");
});

it("fails loudly on an unknown destination", () => {
  // The throw is the intended behaviour: an unknown id is a broken record,
  // and it must fail in a gate rather than render a dead or wrong link.
  expect(() => learningUrl("not-a-lab", "en")).toThrow(
    "Unknown learning destination",
  );
});
