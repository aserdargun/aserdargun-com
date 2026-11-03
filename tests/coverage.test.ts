import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  coverageMeaning,
  datasets,
  domains,
  evenTaskShare,
  getDataset,
  prepareData,
} from "../src/core/datasets";
import { coverageTerm, evaluate } from "../src/core/evaluation";
import { defaultConfig } from "../src/core/models";
import type { DatasetId } from "../src/core/types";

/* The data lab publishes a coverage percentage per task and told the reader how
   to read it: "100% means the authored target quota is met."

   The engine never measured that. The percentage is the task's distinct
   training groups divided by an even fifth of the prepared training rows, so
   100% means the task holds as much unique support as an even five-task split
   would give. The authored quota decides how the rows are distributed - it is
   always filled by the sampler - and it is not what 100% means. A reader
   following the published sentence would have concluded that the clean
   dataset was short of support for its billing and policy tasks, and that the
   narrow dataset was short everywhere, when the numbers say something else.

   The reading now lives in `src/core/datasets.ts`, next to the arithmetic it
   describes, and these tests hold the two together: the number is measured
   against an even fifth, 100% means exactly what the copy says it means, the
   evaluation scores from the shares the reader sees, and the component renders
   the record instead of a hand-written caption. */

const read = (relative: string) =>
  readFileSync(join(import.meta.dirname, "..", relative), "utf8");

/** The task's distinct training groups and its share of the prepared rows. */
const support = (dataset: DatasetId, task: number) => {
  const d = prepareData({ ...defaultConfig, dataset });
  const groups = new Set(
    d.train
      .filter((r) => r.domain === task && r.flag !== "out-of-domain")
      .map((r) => r.duplicateGroup),
  ).size;
  return { groups, share: groups / d.train.length };
};

const all: DatasetId[] = ["clean", "noisy", "narrow", "mixed"];

describe("the published reading of the coverage percentage", () => {
  it("measures every task against an even fifth of the prepared rows", () => {
    expect(domains.length).toBe(5);
    expect(evenTaskShare).toBeCloseTo(0.2);
    for (const dataset of all) {
      const d = prepareData({ ...defaultConfig, dataset });
      d.coverage.forEach((value, task) => {
        const { share } = support(dataset, task);
        expect(value, `${dataset} task ${task}`).toBeCloseTo(
          Math.min(1, share / evenTaskShare),
          10,
        );
      });
    }
  });

  it("reaches 100% exactly when a task holds an even fifth of the rows", () => {
    for (const dataset of all) {
      const d = prepareData({ ...defaultConfig, dataset });
      d.coverage.forEach((value, task) => {
        const { share } = support(dataset, task);
        expect(
          value === 1,
          `${dataset} task ${task} shows ${value} for a share of ${share}`,
        ).toBe(share >= evenTaskShare);
      });
    }
  });

  it("states the basis the number is measured against, in both locales", () => {
    const percent = `${Math.round(evenTaskShare * 100)}%`;
    expect(coverageMeaning.en).toContain(percent);
    expect(coverageMeaning.tr).toContain(percent);
    // The published reading must not turn the authored quota into the 100%
    // point again. The quota fills the sampler; it is not a verdict.
    expect(coverageMeaning.en).not.toContain("quota");
    expect(coverageMeaning.tr).not.toContain("kota");
  });

  it("renders the reading from the record, not a hand-written caption", () => {
    const source = read("src/components/DataLab.tsx");
    expect(source).toContain("coverageMeaning");
    expect(source).not.toContain("100% means the authored target quota");
    expect(source).not.toContain("kurgusal hedef kotasının karşılandığını");
  });

  it("scores from the same shares the reader sees", () => {
    const c = { ...defaultConfig };
    const d = prepareData(c);
    expect(coverageTerm(d)).toBeCloseTo(
      d.coverage.reduce((a, b) => a + b, 0) / d.coverage.length,
      10,
    );
    const without = evaluate(c, { ...d, coverage: d.coverage.map(() => 0) });
    const full = evaluate(c, { ...d, coverage: d.coverage.map(() => 1) });
    expect(full.adapted.domain).toBeGreaterThan(without.adapted.domain);
    expect(full.honestHeldOut).toBeGreaterThan(without.honestHeldOut);
  });

  it("leaves the narrow dataset with the policy gap the copy promises", () => {
    const narrow = prepareData({ ...defaultConfig, dataset: "narrow" });
    const policy = domains.findIndex((d) => d.en === "Policy");
    const technical = domains.findIndex((d) => d.en === "Technical");
    const policyShare = support("narrow", policy).share;
    const technicalShare = support("narrow", technical).share;
    expect(policyShare).toBeLessThan(technicalShare);
    expect(policyShare).toBeLessThan(evenTaskShare);
    expect(narrow.coverage[policy]).toBeLessThan(1);
    expect(narrow.coverage[technical]).toBe(1);
    // The narrow profile really is authored that way.
    expect(getDataset("narrow").coverage[policy]).toBeLessThan(
      getDataset("narrow").coverage[technical],
    );
  });

  it("evaluates against all five tasks, as the copy states", () => {
    for (const dataset of all) {
      const d = prepareData({ ...defaultConfig, dataset });
      for (const bank of [d.validation, d.test]) {
        expect(new Set(bank.map((r) => r.domain)).size).toBe(domains.length);
      }
    }
  });

  it("publishes one reading for every dataset the lab offers", () => {
    expect(datasets.length).toBe(all.length);
    expect(coverageMeaning.en.trim()).not.toBe("");
    expect(coverageMeaning.tr.trim()).not.toBe("");
  });
});
