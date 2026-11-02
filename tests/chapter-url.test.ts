import { describe, it, expect } from "vitest";
import { learningLink } from "@aserdargun/lab-core";
import { chapterUrl, readEntry } from "../src/ils/routing";
import { guidedLesson } from "../src/ils/catalog";
import { lessons } from "../src/lessons/lessons";

// The chapter parameter is the only address that identifies a position inside
// the lesson, and the manifest publishes a route that uses it. These tests hold
// the two directions of that contract together: the address the lab writes has
// to name the chapter that is on screen, and the address the lab reads has to
// resolve back to the same chapter.

const landing = (workload: "prefill" | "decode") =>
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
  );

describe("the address bar names the chapter", () => {
  it("builds the published lesson address for a chapter", () => {
    const url = chapterUrl(new URL("https://tfl.aserdargun.com/"), 4);
    expect(url?.searchParams.get("lesson")).toBe(guidedLesson.id);
    expect(url?.searchParams.get("chapter")).toBe("4");
  });

  it("keeps the parameters that are not the chapter", () => {
    const url = chapterUrl(
      new URL("https://tfl.aserdargun.com/?lang=tr&experiment=kv"),
      6,
    );
    expect(url?.searchParams.get("lang")).toBe("tr");
    expect(url?.searchParams.get("experiment")).toBe("kv");
    expect(url?.searchParams.get("chapter")).toBe("6");
  });

  it("refuses an address for a chapter that does not exist", () => {
    // A chapter outside the lesson list has no address, because the checkpoint
    // loader would throw on it.
    expect(
      chapterUrl(new URL("https://tfl.aserdargun.com/"), lessons.length),
    ).toBeNull();
    expect(chapterUrl(new URL("https://tfl.aserdargun.com/"), -1)).toBeNull();
    expect(chapterUrl(new URL("https://tfl.aserdargun.com/"), 1.5)).toBeNull();
  });

  it("reads back every chapter it writes", () => {
    for (let index = 0; index < lessons.length; index++) {
      const url = chapterUrl(new URL("https://tfl.aserdargun.com/"), index)!;
      expect(readEntry(url).chapter, `chapter ${index}`).toBe(index);
    }
  });

  it("keeps the chapter the reader chose over a handoff landing chapter", () => {
    // A reader who arrives from GEX lands on the chapter that phase teaches,
    // then moves to another chapter. The address has to name the chapter that
    // is on screen, so the explicit chapter wins over the landing one.
    const handoff = landing("prefill");
    expect(readEntry(new URL(handoff)).chapter).toBe(4);
    const chosen = chapterUrl(new URL(handoff), 7)!;
    expect(readEntry(chosen).chapter).toBe(7);
  });

  it("leaves a handoff without a chapter on its landing chapter", () => {
    // The GEX → TFL contract hardcodes the landing chapters, so a handoff that
    // names no chapter must still open the chapter its phase teaches.
    for (const [workload, chapter] of [
      ["prefill", 4],
      ["decode", 6],
    ] as const) {
      expect(readEntry(new URL(landing(workload))).chapter).toBe(chapter);
    }
  });
});
