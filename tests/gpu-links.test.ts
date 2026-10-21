import { describe, it, expect } from "vitest";
import { learningLink } from "@aserdargun/lab-core";
import { lessons } from "../src/lessons/lessons";
import {
  gpuChapterPhase,
  gpuLandingChapter,
  gpuPhaseFor,
  requestGpuPhase,
} from "../src/lessons/gpu";
import { gpuHandoff } from "../src/ils/context";
import { readEntry } from "../src/ils/routing";

/** The chapter whose English title is the given one. */
const chapter = (en: string) => lessons.findIndex((l) => l.title[0] === en);

/** The scene a phase reaches, as the published GEX path. */
const scene = (phase: "prefill" | "decode") =>
  new URL(gpuHandoff(phase, "en")).pathname;

/** The chapter a learner returning from GEX lands on for a phase. */
const returnedChapter = (workload: "prefill" | "decode") =>
  readEntry(
    new URL(
      learningLink(
        "https://tfl.aserdargun.com/",
        {
          version: "0.1",
          sourceLab: "gex",
          sourceExperiment: "tensor",
          targetLab: "tfl",
          targetConcept: `concept:${workload}`,
          payload: {
            workload,
            batchClass: "single",
            sequenceClass: "short",
          },
        },
        "en",
      ),
    ),
  ).chapter;

describe("a chapter's GPU counterpart", () => {
  it("sends a chapter about runtime memory to the memory scene", () => {
    // The defect this pins: the KV cache chapter and the streaming chapter
    // are decode-side subjects, and the matrix scene teaches the opposite
    // mechanism. A reader who clicks through from either one was being sent
    // to the wrong GPU lesson.
    expect(gpuChapterPhase(chapter("Remember"))).toBe("decode");
    expect(gpuChapterPhase(chapter("Stream"))).toBe("decode");
    expect(scene(gpuChapterPhase(chapter("Remember"))!)).toBe("/gex/memory");
    expect(scene(gpuChapterPhase(chapter("Stream"))!)).toBe("/gex/memory");
  });

  it("sends a chapter about matrix compute to the tensor scene", () => {
    expect(gpuChapterPhase(chapter("Prefill"))).toBe("prefill");
    expect(scene(gpuChapterPhase(chapter("Prefill"))!)).toBe("/gex/tensor");
  });

  it("gives every phase exactly one landing chapter", () => {
    for (const phase of ["prefill", "decode"] as const) {
      const landings = lessons.filter(
        (l) => l.gpuPhase === phase && l.gpuLanding,
      );
      expect(landings, phase).toHaveLength(1);
      expect(gpuLandingChapter(phase)).toBe(lessons.indexOf(landings[0]));
    }
  });

  it("keeps the landing chapters the GEX lab links back to", () => {
    // GEX links back to TFL with these chapter numbers, so the two repos share
    // one contract. Pinning the numbers makes a reordered lesson list fail
    // here instead of silently landing a reader on the wrong chapter.
    expect(gpuLandingChapter("prefill")).toBe(chapter("Prefill"));
    expect(gpuLandingChapter("decode")).toBe(chapter("Decode"));
    expect(gpuLandingChapter("prefill")).toBe(4);
    expect(gpuLandingChapter("decode")).toBe(6);
  });

  it("lands a returning learner on the chapter that teaches their phase", () => {
    expect(returnedChapter("prefill")).toBe(gpuLandingChapter("prefill"));
    expect(returnedChapter("decode")).toBe(gpuLandingChapter("decode"));
    expect(returnedChapter("prefill")).not.toBe(returnedChapter("decode"));
  });

  it("invents no phase for a chapter that has no GPU counterpart", () => {
    // Queueing, tokenizing, scheduling, batching and comparison are not GPU
    // phases, so they declare none and fall back to the request's own phase.
    for (const title of [
      "Send",
      "Tokenize",
      "Wait",
      "Schedule",
      "Share",
      "Optimize",
    ])
      expect(gpuChapterPhase(chapter(title)), title).toBeUndefined();
  });
});

describe("one rule for every GPU link on the page", () => {
  it("prefers the chapter's phase and otherwise follows the request", () => {
    expect(gpuPhaseFor(chapter("Remember"), 0)).toBe("decode");
    expect(gpuPhaseFor(chapter("Prefill"), 12)).toBe("prefill");
    expect(gpuPhaseFor(chapter("Send"), 0)).toBe("prefill");
    expect(gpuPhaseFor(chapter("Send"), 4)).toBe("decode");
  });

  it("reads the request's phase from its delivered tokens", () => {
    expect(requestGpuPhase(0)).toBe("prefill");
    expect(requestGpuPhase(1)).toBe("decode");
  });

  it("never resolves a chapter to a scene its phase does not teach", () => {
    for (let index = 0; index < lessons.length; index++) {
      const phase = gpuPhaseFor(index, 0);
      expect(["/gex/tensor", "/gex/memory"]).toContain(scene(phase));
    }
  });
});
