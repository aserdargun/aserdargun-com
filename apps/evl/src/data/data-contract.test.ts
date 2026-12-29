import { describe, expect, it } from "vitest";

import { evaluateContract, REVIEW_DUE_SOON_DAYS } from "../domain/evaluate-contract";
import { LAYER_IDS, parseContract, TARGET_IDS } from "../domain/schemas";
import { evidenceSources } from "./evidence";
import { patterns } from "./patterns";
import { portfolioApps } from "./portfolio";
import {
  REFERENCE_REVIEW_DAYS,
  referenceContractFor,
  referenceContracts,
} from "./reference-contracts";
import { targets } from "./targets";

describe("bundled EVL data", () => {
  it("provides one valid reference contract for every target", () => {
    expect(targets).toHaveLength(7);
    expect(targets.map(({ id }) => id).sort()).toEqual(
      referenceContracts.map(({ targetId }) => targetId).sort(),
    );
    referenceContracts.forEach((contract) =>
      expect(() => parseContract(contract)).not.toThrow(),
    );
  });

  it("resolves every evidence reference used by contracts and patterns", () => {
    const sourceIds = new Set(evidenceSources.map(({ id }) => id));
    const contractReferences = referenceContracts.flatMap((contract) => [
      ...contract.evidenceSourceIds,
      ...LAYER_IDS.flatMap(
        (layerId) => contract.layers[layerId].evidenceSourceIds,
      ),
    ]);
    const patternReferences = patterns.flatMap(
      ({ evidenceSourceIds }) => evidenceSourceIds,
    );

    expect(
      [...contractReferences, ...patternReferences].every((id) =>
        sourceIds.has(id),
      ),
    ).toBe(true);
  });

  it("keeps target IDs and source IDs unique", () => {
    expect(new Set(targets.map(({ id }) => id)).size).toBe(targets.length);
    expect(new Set(evidenceSources.map(({ id }) => id)).size).toBe(
      evidenceSources.length,
    );
  });

  it("resolves every pattern the ledger publishes a source as supporting", () => {
    // The reference above is checked from the contract and pattern side; this is
    // the other direction. The ledger renders a source's scope from the
    // patterns it claims to support, and its layer filter resolves the same
    // ids. An id that resolves to nothing therefore drops the pattern out of
    // the published scope and out of the filter without any error, so the
    // reference has to be checked from this side too.
    const patternIds = new Set(patterns.map(({ id }) => id));
    const unresolved = evidenceSources.flatMap(({ id, supportedPatternIds }) =>
      supportedPatternIds
        .filter((patternId) => !patternIds.has(patternId))
        .map((patternId) => `${id} -> ${patternId}`),
    );

    expect(unresolved).toEqual([]);
  });

  it("keeps every layer the ledger offers as a filter reachable", () => {
    // patternSchema already rejects a layer outside LAYER_IDS at import, so
    // this is the other half: a filter control is built from LAYER_IDS, and a
    // layer that no source reaches would render an empty table with nothing to
    // explain why it is empty.
    const unreached = LAYER_IDS.filter(
      (layerId) =>
        !evidenceSources.some((source) =>
          patterns
            .filter((pattern) => source.supportedPatternIds.includes(pattern.id))
            .some(({ layerIds }) => layerIds.includes(layerId)),
        ),
    );
    expect(unreached).toEqual([]);
  });

  it("ships reference contracts that start at ready", () => {
    for (const contract of referenceContracts) {
      const target = targets.find(({ id }) => id === contract.targetId);
      expect(target).toBeDefined();
      expect(
        evaluateContract(
          contract,
          target!,
          evidenceSources,
          "2026-09-03T06:00:00.000Z",
        ).gate,
      ).toBe("ready");
    }
  });

  it("keeps the shipped example out of the review window whatever day it is read", () => {
    /* A review date written as a literal in the reference contract rots. The
       engine treats a review inside its due-soon window as a warning, so the
       example the reader opens slid from ready to conditional on its own, and
       every test that froze the clock before that date kept it green. The
       contract is now dated from the day it is read, so the review the
       example carries never falls inside the window it is judged against.

       Only the review findings are asserted here. The bundled evidence has
       its own honesty — a source verified on a date goes stale after a year,
       and the engine is right to say so — and that is a different mechanism
       with its own maintenance, not something the example's review date
       controls. */
    for (const offsetDays of [0, 30, 300, 1000]) {
      const readAt = new Date(
        Date.UTC(2026, 0, 1) + offsetDays * 24 * 60 * 60 * 1000,
      );
      for (const targetId of TARGET_IDS) {
        const contract = referenceContractFor(targetId, "en", readAt);
        const target = targets.find(({ id }) => id === targetId);
        const { findings } = evaluateContract(
          contract,
          target!,
          evidenceSources,
          readAt.toISOString(),
        );
        expect(findings.map(({ code }) => code)).not.toContain("review-due-soon");
        expect(findings.map(({ code }) => code)).not.toContain("review-overdue");
      }
    }
  });

  it("opens the shipped example in the ready state on the day it is read", () => {
    const readAt = new Date();
    for (const targetId of TARGET_IDS) {
      const contract = referenceContractFor(targetId, "en", readAt);
      const target = targets.find(({ id }) => id === targetId);
      expect(
        evaluateContract(contract, target!, evidenceSources, readAt.toISOString())
          .gate,
      ).toBe("ready");
    }
  });

  it("dates the shipped review beyond the engine's due-soon window", () => {
    const readAt = new Date("2026-11-02T00:00:00.000Z");
    const contract = referenceContractFor("agent", "en", readAt);
    const daysUntilReview =
      (new Date(`${contract.reviewDate}T00:00:00.000Z`).getTime() -
        readAt.getTime()) /
      (24 * 60 * 60 * 1000);
    expect(daysUntilReview).toBe(REFERENCE_REVIEW_DAYS);
    expect(daysUntilReview).toBeGreaterThan(REVIEW_DUE_SOON_DAYS);
  });

  it("marks CTX active and every active relationship link as HTTPS", () => {
    expect(portfolioApps.find(({ code }) => code === "ctx")).toMatchObject({
      status: "active",
      url: "https://ctx.aserdargun.com/",
    });
    expect(
      portfolioApps
        .filter(({ status }) => status === "active")
        .every(({ url }) => url?.startsWith("https://")),
    ).toBe(true);
  });

  it("ships current primary evidence metadata", () => {
    expect(
      evidenceSources.find(({ id }) => id === "anthropic-agent-evals"),
    ).toMatchObject({ publishedAt: "2026-01-09", verifiedAt: "2026-09-21" });
    expect(
      evidenceSources.find(({ id }) => id === "openai-graders")?.url,
    ).toBe("https://developers.openai.com/api/docs/guides/graders");
    expect(
      evidenceSources.find(({ id }) => id === "nist-ai-800-3")?.title,
    ).toBe("Expanding the AI Evaluation Toolbox with Statistical Models");
    expect(
      evidenceSources.find(({ id }) => id === "nist-tevv-athlon"),
    ).toMatchObject({
      publishedAt: "2026-08-07",
      verifiedAt: "2026-09-21",
      tier: "official_guidance",
    });
  });
});
