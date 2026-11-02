import { readTflContext } from "./context";
import { guidedLesson } from "./catalog";
import { scenarios } from "../core/scenarios";
import { lessons } from "../lessons/lessons";
import { gpuLandingChapter } from "../lessons/gpu";
import type { ScenarioId } from "../core/types";
/**
 * Resolves a `?chapter=` parameter against the lesson count that owns it.
 *
 * The upper bound is the lesson list, never the width of a digit: a
 * single-character pattern rejects a real chapter the moment the list outgrows
 * that width, and accepts one the moment a lesson is removed. `total` is passed
 * in rather than read from the module so this bound can be exercised at a size
 * the current lesson list does not happen to reach.
 */
export function readChapter(raw: string | null, total: number): number | null {
  // Canonical decimal only: no sign, no padding, no exponent, no other base.
  // "01" is rejected rather than folded to 1, so one chapter index has exactly
  // one URL and a link copied from the address bar always round-trips.
  if (raw === null || !/^(0|[1-9][0-9]*)$/.test(raw)) return null;
  const index = Number(raw);
  return index < total ? index : null;
}

/**
 * The address that names a chapter.
 *
 * The manifest publishes one route for the lesson, and the chapter parameter is
 * the only address that identifies a position inside it. This builds that
 * address from the URL the reader is on, so the address bar keeps naming the
 * chapter that is open: a link copied from the address bar shares the chapter
 * being read, and a reload restores it. An index outside the lesson list has
 * no address, so none is built.
 */
export function chapterUrl(url: URL, index: number): URL | null {
  if (!Number.isInteger(index) || index < 0 || index >= lessons.length)
    return null;
  const next = new URL(url.href);
  next.searchParams.set("lesson", guidedLesson.id);
  next.searchParams.set("chapter", String(index));
  return next;
}

export function readEntry(url: URL): {
  experiment: ScenarioId;
  chapter: number | null;
} {
  // The chapter this address names, when the address names one at all.
  const named =
    url.searchParams.get("lesson") === guidedLesson.id
      ? readChapter(url.searchParams.get("chapter"), lessons.length)
      : null;
  const context = readTflContext(url);
  if (context)
    return {
      experiment: "single",
      // The chapter is chosen by the phase the returning learner was reading,
      // not by a literal chapter number — unless the reader has since moved to
      // another chapter, in which case the address they carry names that one.
      chapter: named ?? gpuLandingChapter(context.payload.workload),
    };
  const raw = url.searchParams.get("experiment");
  const experiment = scenarios.find((x) => x.id === raw)?.id ?? "single";
  return { experiment, chapter: named };
}
