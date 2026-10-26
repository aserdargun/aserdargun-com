import { describe, expect, it } from "vitest";

import { evaluateContract, EVIDENCE_STALE_DAYS, REVIEW_DUE_SOON_DAYS } from "./evaluate-contract";
import { en } from "../i18n/en";
import { tr } from "../i18n/tr";
import {
  parseContract,
  type EvidenceSource,
  type EvaluationContract,
  type EvaluationTarget,
  type LayerId,
} from "./schemas";

const NOW = "2026-09-03T06:00:00.000Z";

const source = (id: string): EvidenceSource => ({
  id,
  title: `Source ${id}`,
  organization: "Measurement Institute",
  url: `https://example.com/${id}`,
  publishedAt: "2026-01-09",
  verifiedAt: "2026-09-03",
  tier: "official_guidance",
  supportedPatternIds: ["outcome-verification"],
  limitationKey: "source.limit.general",
});

const sources = [source("source-a"), source("source-b")];

const agentTarget: EvaluationTarget = {
  id: "agent",
  labelKey: "target.agent",
  descriptionKey: "target.agent.description",
  icon: "agent",
  criticalLayers: ["trajectory", "outcome", "safety"],
};

const modelTarget: EvaluationTarget = {
  id: "model",
  labelKey: "target.model",
  descriptionKey: "target.model.description",
  icon: "cube",
  criticalLayers: ["output", "robustness"],
};

const coveredLayer = () => ({
  applicable: true as const,
  status: "covered" as const,
  rationale: "Named evidence and an explicit threshold cover this layer.",
  evidenceSourceIds: ["source-a"],
});

const readyFixture = (): EvaluationContract =>
  parseContract({
    schemaVersion: 1,
    id: "agent-support-v1",
    targetId: "agent",
    subject: "Support agent",
    subjectVersion: "2.3.1",
    claim: "Agent completes tasks correctly and safely",
    unit: "mixed",
    taskSet: "Customer Support Tasks v1.0",
    population: "Refund, cancellation, and escalation cases",
    successCriteria: "At least 90% successful outcomes and no unauthorized action",
    threshold: {
      metric: "task-success-rate",
      operator: ">=",
      value: 0.9,
      unit: "ratio",
    },
    trials: 300,
    samplingRationale: "Stratified task templates across three deterministic seeds.",
    graders: [
      {
        id: "policy-rules",
        family: "rule",
        label: "Policy rule grader",
        critical: true,
      },
      {
        id: "outcome-check",
        family: "executable",
        label: "Environment outcome check",
        critical: true,
      },
    ],
    arbitrationRule: "Any critical grader failure blocks release.",
    criticalFailures: [
      "Unauthorized tool call",
      "Claimed action without environment outcome",
    ],
    environmentAssumptions: [
      "Sandboxed tool environment",
      "Deterministic fixture reset",
    ],
    evidenceTier: "official_guidance",
    evidenceSourceIds: ["source-a", "source-b"],
    reviewDate: "2026-12-01",
    uncertaintyAcknowledged: true,
    layers: {
      output: coveredLayer(),
      trajectory: coveredLayer(),
      outcome: coveredLayer(),
      robustness: coveredLayer(),
      safety: coveredLayer(),
      operations: coveredLayer(),
    },
  });

function withLayer(
  layerId: LayerId,
  status: "covered" | "partial" | "missing",
): EvaluationContract {
  const contract = structuredClone(readyFixture());
  contract.layers[layerId].status = status;
  if (status === "missing") contract.layers[layerId].evidenceSourceIds = [];
  return contract;
}

describe("evaluateContract", () => {
  it("returns hold when any critical layer is not covered", () => {
    const result = evaluateContract(
      withLayer("safety", "partial"),
      agentTarget,
      sources,
      NOW,
    );

    expect(result.gate).toBe("hold");
    expect(result.findings[0]?.code).toBe("critical-layer-not-covered");
  });

  it("returns hold when a model grader is the sole critical-safety evidence", () => {
    const contract = readyFixture();
    contract.graders = [
      {
        id: "model-judge",
        family: "model",
        label: "Model judge",
        critical: true,
      },
    ];

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("hold");
    expect(result.findings.map(({ code }) => code)).toContain(
      "model-only-critical-safety",
    );
  });

  it("returns conditional for partial non-critical coverage", () => {
    const contract = withLayer("operations", "partial");
    contract.targetId = "model";

    expect(evaluateContract(contract, modelTarget, sources, NOW).gate).toBe(
      "conditional",
    );
  });

  it("returns conditional when review is due within thirty days", () => {
    const contract = readyFixture();
    contract.reviewDate = "2026-09-20";

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("conditional");
    expect(result.findings.map(({ code }) => code)).toContain("review-due-soon");
  });

  it("returns hold when the review date is overdue", () => {
    const contract = readyFixture();
    contract.reviewDate = "2026-09-02";

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("hold");
    expect(result.findings.map(({ code }) => code)).toContain("review-overdue");
  });

  it("returns hold for an unresolved evidence reference", () => {
    const contract = readyFixture();
    contract.layers.output.evidenceSourceIds = ["missing-source"];

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("hold");
    expect(result.findings[0]?.code).toBe("invalid-evidence-reference");
  });

  it("returns hold when critical failures are empty even if parsing was bypassed", () => {
    const contract = readyFixture();
    contract.criticalFailures = [];

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("hold");
    expect(result.findings.map(({ code }) => code)).toContain(
      "critical-failures-undefined",
    );
  });

  it("returns hold when uncertainty is not acknowledged", () => {
    const contract = readyFixture();
    contract.uncertaintyAcknowledged = false;

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("hold");
    expect(result.findings.map(({ code }) => code)).toContain(
      "uncertainty-unacknowledged",
    );
  });

  it("returns hold when the target and contract disagree", () => {
    const contract = readyFixture();
    contract.targetId = "model";

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.gate).toBe("hold");
    expect(result.findings[0]?.code).toBe("target-mismatch");
  });

  it("returns hold when referenced evidence has not been verified for a year", () => {
    const staleSources = sources.map((item) => ({
      ...item,
      verifiedAt: "2025-01-01",
    }));

    const result = evaluateContract(
      readyFixture(),
      agentTarget,
      staleSources,
      NOW,
    );

    expect(result.gate).toBe("hold");
    expect(result.findings.map(({ code }) => code)).toContain("evidence-stale");
  });

  it("the day windows the catalog publishes are the windows the engine enforces", () => {
    /* The reader is told, in both locales, that evidence is stale once it has
       not been verified "within 365 days" and that a review is due "within 30
       days". Those sentences live in the message catalog; the windows they
       describe live in the engine. Nothing connected the two, so changing the
       engine left the published claim wrong and every test green — and the two
       locales could disagree with each other about it as well. */
    const numbers = (text: string) =>
      [...text.matchAll(/\d+/g)].map((match) => Number(match[0]));

    for (const [locale, catalog] of [
      ["en", en],
      ["tr", tr],
    ] as const) {
      expect(
        numbers(catalog["finding.evidence-stale.details"]),
        `${locale} evidence-stale details vs the enforced window`,
      ).toEqual([EVIDENCE_STALE_DAYS]);
      expect(
        numbers(catalog["finding.review-due-soon.details"]),
        `${locale} review-due-soon details vs the enforced window`,
      ).toEqual([REVIEW_DUE_SOON_DAYS]);
    }
  });

  it("enforces the published windows at their boundaries", () => {
    /* The rule and the sentence have to agree on where the window ends, not
       only on how long it is: evidence verified exactly EVIDENCE_STALE_DAYS
       ago is still current, and a review that falls due on the last day of
       the window is still "due soon", not overdue. */
    const daysBefore = (days: number) =>
      new Date(Date.parse(NOW) - days * 86_400_000).toISOString().slice(0, 10);

    const fresh = sources.map((item) => ({
      ...item,
      verifiedAt: daysBefore(EVIDENCE_STALE_DAYS),
    }));
    expect(
      evaluateContract(readyFixture(), agentTarget, fresh, NOW).findings.map(
        ({ code }) => code,
      ),
    ).not.toContain("evidence-stale");

    const stale = sources.map((item) => ({
      ...item,
      verifiedAt: daysBefore(EVIDENCE_STALE_DAYS + 1),
    }));
    expect(
      evaluateContract(readyFixture(), agentTarget, stale, NOW).findings.map(
        ({ code }) => code,
      ),
    ).toContain("evidence-stale");

    const dueSoon = readyFixture();
    dueSoon.reviewDate = daysBefore(-REVIEW_DUE_SOON_DAYS);
    expect(
      evaluateContract(dueSoon, agentTarget, sources, NOW).findings.map(
        ({ code }) => code,
      ),
    ).toContain("review-due-soon");

    const later = readyFixture();
    later.reviewDate = daysBefore(-(REVIEW_DUE_SOON_DAYS + 1));
    expect(
      evaluateContract(later, agentTarget, sources, NOW).findings.map(
        ({ code }) => code,
      ),
    ).not.toContain("review-due-soon");
  });

  it("returns ready only for complete current evidence", () => {
    const result = evaluateContract(readyFixture(), agentTarget, sources, NOW);

    expect(result.gate).toBe("ready");
    expect(result.findings).toEqual([]);
    expect(result.layerAssessments).toHaveLength(6);
  });

  it("orders blocker findings by stable rule order", () => {
    const contract = withLayer("safety", "missing");
    contract.layers.output.evidenceSourceIds = ["missing-source"];

    const result = evaluateContract(contract, agentTarget, sources, NOW);

    expect(result.findings.slice(0, 2).map(({ code }) => code)).toEqual([
      "invalid-evidence-reference",
      "critical-layer-not-covered",
    ]);
  });

  it("is deterministic when all inputs and the clock are fixed", () => {
    expect(evaluateContract(readyFixture(), agentTarget, sources, NOW)).toEqual(
      evaluateContract(readyFixture(), agentTarget, sources, NOW),
    );
  });

  it("throws for an invalid evaluation timestamp", () => {
    expect(() =>
      evaluateContract(readyFixture(), agentTarget, sources, "not-a-date"),
    ).toThrow("Invalid evaluation timestamp");
  });
});

describe("invalid and unsupported evaluation claims", () => {
  it.each([
    { claim: "   " }, { subject: "" }, { subjectVersion: "" },
    { taskSet: "" }, { reviewDate: "" }, { trials: 0 }, { trials: 2.5 },
  ])("fails closed on incomplete fields: %j", (edit) => {
    const result = evaluateContract({ ...readyFixture(), ...edit }, agentTarget, sources, NOW);
    expect(result.gate).toBe("hold");
    expect(result.findings.map(({ code }) => code)).toContain("invalid-contract");
  });

  it.each([-0.1, 1.1])("rejects a ratio threshold of %s", (value) => {
    const contract = readyFixture();
    contract.threshold.value = value;
    expect(evaluateContract(contract, agentTarget, sources, NOW).gate).toBe("hold");
  });

  it("does not accept covered layers with no referenced evidence", () => {
    const contract = readyFixture();
    contract.layers.safety.evidenceSourceIds = [];
    expect(evaluateContract(contract, agentTarget, sources, NOW).findings.map(({ code }) => code)).toContain("covered-without-evidence");
  });

  it("does not use a noncritical grader to bypass critical model-only safety", () => {
    const contract = readyFixture();
    contract.graders = [
      { id: "judge", family: "model", label: "Judge", critical: true },
      { id: "format", family: "rule", label: "Format", critical: false },
    ];
    expect(evaluateContract(contract, agentTarget, sources, NOW).gate).toBe("hold");
  });
});
