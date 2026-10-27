import { expect, it } from "vitest";
import { growth } from "../src/core/evaluation";
import { createRun, runUntilStop } from "../src/core/runtime";
import { scenarios } from "../src/core/scenarios";
import { parameterStatement } from "../src/lessons/evidence";

/* The evidence surface tells the reader which numbers on this site are
   parameters of the educational model rather than measurements of anything.
   Those numbers were written out by hand, so nothing stopped the runtime from
   moving on without them: the execution budget, the one-use grant expiry and
   the expected change would each have kept their old value in the paragraph
   while the run behind it behaved differently.

   One of them was already wrong. The sentence named a 30-unit budget, and the
   budget scenario runs with 3 units, so a reader inside that scenario was told
   about a number the simulation was not using.

   Every value below is read from the runtime itself - from a scenario's own
   budget, from the approval a run really issued, and from the formula the
   evaluation really uses - rather than from a constant the paragraph happens
   to share. The prose stays free; the numbers are what the gate holds. */

const revenue = scenarios.find((scenario) => scenario.id === "revenue");
const budgetScenario = scenarios.find((scenario) => scenario.id === "budget");
const run = runUntilStop(createRun("revenue"));
const approval = run.approvals[0];

const previous = run.state.values.find((value) => value.quarter === "Q2");
const latest = run.state.values.find((value) => value.quarter === "Q3");
const expectedChange = growth(previous!.value, latest!.value);

const grantSeconds = (approval!.expiresAt - approval!.requestedAt) / 1000;

const digits = (text: string) => (text.match(/\d+(?:\.\d+)?/g) ?? []).sort();

it("reads the parameters it checks from the runtime", () => {
  // The walk must actually reach the runtime, or every assertion below would
  // pass by comparing the paragraph with nothing.
  expect(revenue, "no revenue scenario").toBeDefined();
  expect(budgetScenario, "no budget scenario").toBeDefined();
  expect(approval, "the revenue run issued no approval").toBeDefined();
  expect(previous, "no Q2 value in the run").toBeDefined();
  expect(latest, "no Q3 value in the run").toBeDefined();
  expect(expectedChange, "no expected change in the run").toBeDefined();
  expect(Number.isInteger(expectedChange), "expected change is not whole").toBe(
    true,
  );
  expect(grantSeconds).toBeGreaterThan(0);
});

it("publishes the budget the reader actually runs with", () => {
  const en = parameterStatement.en;
  const tr = parameterStatement.tr;
  // The default budget, and the smaller one the budget scenario runs with.
  expect(en).toContain(`${revenue!.budget}-unit`);
  expect(en).toContain(`${budgetScenario!.budget} units`);
  expect(tr).toContain(`${revenue!.budget} birimlik`);
  expect(tr).toContain(`${budgetScenario!.budget} birim`);
});

it("publishes the grant expiry a real approval carries", () => {
  expect(parameterStatement.en).toContain(`${grantSeconds}-second`);
  expect(parameterStatement.tr).toContain(`${grantSeconds} saniyelik`);
});

it("publishes the expected change the evaluation computes", () => {
  expect(parameterStatement.en).toContain(`${expectedChange}%`);
  expect(parameterStatement.tr).toContain(`%${expectedChange}`);
});

it("publishes no number in that paragraph that the runtime does not use", () => {
  const allowed = new Set([
    String(revenue!.budget),
    String(budgetScenario!.budget),
    String(grantSeconds),
    String(expectedChange),
  ]);
  for (const value of digits(parameterStatement.en))
    expect(allowed.has(value), `unaccounted number ${value}`).toBe(true);
  // The Turkish half carries the same numbers as the English one.
  expect(digits(parameterStatement.tr)).toEqual(digits(parameterStatement.en));
});
