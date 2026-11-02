import {
  parseManifest,
  type ExperimentDefinition,
  type LessonDefinition,
} from '@aserdargun/lab-core';
import raw from '../../lab.manifest.json';
import rawExperiments from './experiments.json';
import { learningCopy } from '../ui/learning';
import type { Lesson } from '../ui/learning';
export const manifest = parseManifest(raw);
export const experiments = rawExperiments as ExperimentDefinition<{ experimentVersion: string }>[];
/**
 * A lesson is identified by the id it carries in both the manifest and the
 * learning copy. Binding by position instead would let a reordered manifest
 * publish a route that opens a different exercise.
 */
function copyFor(id: string): { en: Lesson; tr: Lesson } {
  const en = learningCopy.en.lessons.find((lesson) => lesson.id === id);
  const tr = learningCopy.tr.lessons.find((lesson) => lesson.id === id);
  if (!en || !tr) throw new Error(`No learning copy for lesson "${id}".`);
  return { en, tr };
}
export const guidedLessons: LessonDefinition[] = manifest.lessons!.map((ref) => {
  const copy = copyFor(ref.id);
  return {
    schemaVersion: '0.1',
    id: ref.id,
    title: ref.title,
    concepts: manifest.concepts,
    steps: copy.en.steps.map((step, j) => ({
      id: `step-${j + 1}`,
      title: { en: step.title, tr: copy.tr.steps[j].title },
      explanation: { en: step.body, tr: copy.tr.steps[j].body },
      experimentId: 'local-foraging',
      completion: { kind: 'manual' },
    })),
  };
});
export function initialRoute(search: string) {
  const p = new URLSearchParams(search);
  const requested = p.get('lesson');
  return {
    lesson: learningCopy.en.lessons.find((lesson) => lesson.id === requested)?.id,
    locale:
      p.get('lang') === 'tr'
        ? ('tr' as const)
        : p.get('lang') === 'en'
          ? ('en' as const)
          : undefined,
  };
}
