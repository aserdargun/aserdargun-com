import { expect, it } from 'vitest';
import { validateCatalog } from '@aserdargun/lab-core';
import { manifest, experiments, guidedLessons, initialRoute } from '../src/ils/catalog';
import concepts from '../src/ils/concepts.json';
import { learningCopy } from '../src/ui/learning';
import { VERSIONS } from '../src/experiments/config';
it('maps the current experiment and three real four-step exercises', () => {
  expect(
    validateCatalog(
      manifest,
      experiments,
      guidedLessons,
      concepts.map((c) => c.id),
    ),
  ).toEqual([]);
  expect(experiments[0].config?.experimentVersion).toBe(VERSIONS.experiment);
  expect(manifest.evidence.find((e) => e.id === 'metrics')?.calculatedFrom).toEqual(['world']);
});
it('binds every published lesson to the copy that carries the same id', () => {
  const manifestIds = manifest.lessons!.map((lesson) => lesson.id);
  const enIds = learningCopy.en.lessons.map((lesson) => lesson.id);
  const trIds = learningCopy.tr.lessons.map((lesson) => lesson.id);
  // Both languages publish the same lessons in the same order.
  expect(trIds).toEqual(enIds);
  // The manifest invents no lesson and leaves no copy unpublished.
  expect([...enIds].sort()).toEqual([...manifestIds].sort());
  expect(guidedLessons.map((lesson) => lesson.id)).toEqual(manifestIds);
  for (const lesson of guidedLessons) {
    const en = learningCopy.en.lessons.find((item) => item.id === lesson.id)!;
    const tr = learningCopy.tr.lessons.find((item) => item.id === lesson.id)!;
    // The steps are the copy carrying this id, not the copy at this position.
    expect(lesson.steps.map((step) => step.explanation.en)).toEqual(
      en.steps.map((step) => step.body),
    );
    expect(lesson.steps.map((step) => step.explanation.tr)).toEqual(
      tr.steps.map((step) => step.body),
    );
    // The published title is the title the reader is shown.
    expect(lesson.title.en).toBe(en.title);
    expect(lesson.title.tr).toBe(tr.title);
  }
});
it('publishes a route that opens the lesson it names', () => {
  for (const lesson of manifest.lessons!) {
    const route = new URL(lesson.route, 'https://ant.aserdargun.com');
    expect(lesson.route).toBe(`/?lesson=${lesson.id}#learning`);
    expect(route.hash).toBe('#learning');
    expect(initialRoute(route.search).lesson).toBe(lesson.id);
  }
});
it('sends both languages to one destination and names it as a fragment', () => {
  const en = learningCopy.en.lessons.map((l) => l.target);
  expect(learningCopy.tr.lessons.map((l) => l.target)).toEqual(en);
  // The action link is a same-page jump to a real control, never an external route.
  for (const target of en) expect(target).toMatch(/^#[a-z][a-z0-9-]*$/);
});

it('allowlists lesson routes without interpreting unsupported context or run inputs', () => {
  expect(initialRoute('?lesson=local-decisions&lang=tr')).toEqual({
    lesson: 'local-decisions',
    locale: 'tr',
  });
  expect(initialRoute('?lesson=constructor&ils=bad').lesson).toBeUndefined();
});
