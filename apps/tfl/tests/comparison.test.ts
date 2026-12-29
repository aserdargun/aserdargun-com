import { it, expect, describe } from "vitest";
import {
  comparePolicies,
  comparisonGrid,
  type ComparisonDraft,
} from "../src/core/comparison";
import { scenario, scenarioConfig } from "../src/core/scenarios";
import { scenarioRequests } from "../src/core/scenarios";
import { createSimulation, runToEnd } from "../src/core/simulation";
import { metrics } from "../src/core/metrics";
import type { ScenarioId } from "../src/core/types";

// "Compare policies" is a published capability (capabilities.compare) and the
// lab's headline analytical claim: same workload, different scheduling. Until
// now the whole table lived inside a worker that assigned self.onmessage at
// module scope, so no test could import it and the browser check never clicked
// the button. These tests pin the claims the table actually makes, rather than
// freezing today's numbers: a change to the scheduler that breaks the lesson
// should fail here.

/** The draft the UI itself would build for a scenario (App.tsx newDraft). */
const draftFor = (
  scenarioId: ScenarioId,
  overrides: Partial<ComparisonDraft> = {},
): ComparisonDraft => ({
  scenarioId,
  config: scenarioConfig(scenarioId),
  count: scenario(scenarioId).count,
  promptTokens: scenario(scenarioId).promptTokens,
  output: scenario(scenarioId).output,
  ...overrides,
});

const key = (r: { policy: string; slots: number }) => `${r.policy}/${r.slots}`;

describe("the comparison compares one workload, not four samples", () => {
  it("gives every policy exactly the same tokens to serve", () => {
    // The header promises "Same workload. Different scheduling." If the specs
    // were rebuilt per run, or if createSimulation ever aliased a spec object,
    // the rows would silently diverge and the table would compare two different
    // workloads. Total emitted tokens is the cheapest honest witness of that.
    for (const scenarioId of ["burst", "overload", "kv", "batching"] as const) {
      const rows = comparePolicies(draftFor(scenarioId));
      expect(rows.length).toBeGreaterThan(1);
      expect(new Set(rows.map((r) => r.tokens)).size).toBe(1);
    }
  });

  it("runs every row to completion instead of reporting a partial snapshot", () => {
    // The button says it runs each policy "to completion". A row that stopped
    // early would still print a plausible-looking latency, because runToEnd is
    // what turns an unfinished simulation into a rejected one.
    for (const scenarioId of ["burst", "overload", "single"] as const) {
      const draft = draftFor(scenarioId);
      for (const row of comparePolicies(draft)) {
        expect(key(row), scenarioId).toMatch(/^\w+\/\d+$/);
        expect(row.completed + row.rejected, `${scenarioId} ${key(row)}`)
          .toBe(draft.count);
        expect(row.duration, `${scenarioId} ${key(row)}`).toBeGreaterThan(0);
      }
    }
  });

  it("never prints the same policy and slot size twice", () => {
    // The raw grid lists static twice on purpose: one slot, then full
    // capacity. Those coincide when maxActive is 1, and a table that then shows
    // the identical row twice reads as a result rather than as a duplicate.
    expect(comparisonGrid(4).map(key)).toEqual([
      "static/1",
      "static/4",
      "continuous/4",
      "fair/4",
    ]);
    const collapsed = comparePolicies(
      draftFor("burst", { config: { ...scenarioConfig("burst"), maxActive: 1 } }),
    );
    expect(collapsed.map(key)).toEqual([
      "static/1",
      "continuous/1",
      "fair/1",
    ]);
    expect(new Set(collapsed.map(key)).size).toBe(collapsed.length);
  });

  it("invents no difference when there is nothing to schedule", () => {
    // With a single request all four policies are the same policy. A table
    // that separated them here would be manufacturing a result, which is the
    // opposite of what a lab that publishes its evidence policy owes a reader.
    const rows = comparePolicies(draftFor("single"));
    expect(rows).toHaveLength(4);
    for (const field of ["ttft", "e2e", "duration", "throughput"] as const) {
      expect(new Set(rows.map((r) => r[field])).size, field).toBe(1);
    }
  });
});

describe("the comparison stays honest", () => {
  it("does not mutate the draft it was given", () => {
    const draft = draftFor("burst");
    const before = JSON.stringify(draft);
    comparePolicies(draft);
    expect(JSON.stringify(draft)).toBe(before);
  });

  it("is deterministic for a fixed seed", () => {
    const draft = draftFor("overload");
    expect(comparePolicies(draft)).toEqual(comparePolicies(draft));
  });

  it("uses the same metric path the live panel uses", () => {
    // The worker was free to drift from the panel that shows the running
    // simulation. Recomputing one row through the public path pins the two to
    // the same numbers, so a change to metrics() cannot move the table alone.
    const draft = draftFor("burst");
    const [first] = comparePolicies(draft);
    const replayed = runToEnd(
      createSimulation(
        { ...draft.config, policy: first.policy, maxActive: first.slots },
        scenarioRequests(
          draft.scenarioId,
          draft.count,
          draft.promptTokens,
          draft.output,
          draft.config.seed,
        ),
      ),
    );
    expect(first).toEqual({
      ...first,
      ...metrics(replayed),
      completed: replayed.requests.filter((r) => r.state === "completed").length,
      rejected: replayed.requests.filter((r) => r.state === "rejected").length,
      duration: replayed.time,
    });
  });
});

describe("the lesson the table exists to teach still holds", () => {
  it("shows one active slot costing both latency and throughput under load", () => {
    // This is the claim the comparison is published to demonstrate. It is
    // asserted as a direction rather than as today's numbers: a scheduler
    // change that inverts the ordering has broken the lesson and must be
    // looked at, not re-baselined.
    for (const scenarioId of ["burst", "overload", "kv"] as const) {
      const rows = comparePolicies(draftFor(scenarioId));
      const serial = rows.find((r) => r.policy === "static" && r.slots === 1)!;
      const concurrent = rows.find(
        (r) => r.policy === "continuous" && r.slots === draftFor(scenarioId).config.maxActive,
      )!;
      expect(serial.ttft, scenarioId).toBeGreaterThan(concurrent.ttft!);
      expect(serial.throughput, scenarioId).toBeLessThan(concurrent.throughput);
      expect(concurrent.ttft!, scenarioId).not.toBeNull();
    }
  });

  it("keeps rejected requests out of the completed column", () => {
    // Overload is the only scenario that rejects, and the table shows
    // "Done / rejected" as a pair. If a rejection were ever counted as work
    // done, the throughput column would rise precisely when the lab is
    // overloaded, which is backwards.
    const rows = comparePolicies(draftFor("overload"));
    for (const row of rows) {
      expect(row.rejected, key(row)).toBeGreaterThan(0);
      expect(row.completed + row.rejected).toBe(draftFor("overload").count);
    }
    expect(rows.every((r) => r.requestThroughput <= r.throughput)).toBe(true);
  });
});