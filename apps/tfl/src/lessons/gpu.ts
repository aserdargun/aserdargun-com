import { lessons, type GpuPhase } from "./lessons";

/**
 * One rule for every GPU link on the page.
 *
 * A reader on a chapter that teaches a GPU phase is sent to the scene that
 * phase teaches. A chapter that declares no phase has no GPU counterpart, so
 * the link falls back to the phase the selected request is currently in. Every
 * surface that links to GEX asks this module, so two links carrying the same
 * label can never point at different scenes.
 */
export function gpuPhaseFor(
  chapter: number,
  generated: number,
): GpuPhase {
  return gpuChapterPhase(chapter) ?? requestGpuPhase(generated);
}

/** The GPU phase a chapter teaches, or undefined when it has no counterpart. */
export const gpuChapterPhase = (index: number): GpuPhase | undefined =>
  lessons[index]?.gpuPhase;

/**
 * The chapter a returning learner lands on for a GPU phase.
 *
 * The GEX lab links back to TFL with these chapters, so the mapping is pinned
 * here by meaning: exactly one chapter per phase is marked as its landing. A
 * missing landing yields null rather than a guess, so the reader is not sent
 * to a chapter that teaches the wrong phase.
 */
export const gpuLandingChapter = (phase: GpuPhase): number | null => {
  const index = lessons.findIndex(
    (l) => l.gpuPhase === phase && l.gpuLanding,
  );
  return index < 0 ? null : index;
};

/**
 * The phase a request is in: before the first delivered token it is still
 * prefilling, after that it is decoding.
 */
export const requestGpuPhase = (generated: number): GpuPhase =>
  generated === 0 ? "prefill" : "decode";
