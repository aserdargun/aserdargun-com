import { afterEach, expect, it, vi } from "vitest";
import { atlasPath } from "../../src/app/paths";

afterEach(() => { vi.unstubAllEnvs(); });

it("preserves the selected stage when switching language on the portfolio", () => {
  vi.stubEnv("VITE_PORTFOLIO_BASE", "/wfm/");
  expect(atlasPath("/en?stage=world-model")).toBe("/wfm/en?stage=world-model");
  expect(atlasPath("/tr/concepts")).toBe("/wfm/tr/concepts");
});

it("preserves standalone links", () => {
  vi.stubEnv("VITE_PORTFOLIO_BASE", "");
  expect(atlasPath("/tr/models")).toBe("/tr/models");
});
