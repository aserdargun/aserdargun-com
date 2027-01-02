import { createHash } from 'node:crypto';

export const bloodVersion = '0.0.30';

// Bind the recorded results to the actual programs and their displayed commands.
// Sorting by id keeps this stable when the UI changes its presentation order.
export function bloodCheck(tasks) {
  const cases = tasks.map(({ id, snippets: { blood } }) =>
    [id, blood.file, blood.run, blood.code, blood.expect]);
  cases.sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  return {
    version: bloodVersion,
    count: cases.length,
    sha256: createHash('sha256').update(JSON.stringify(cases)).digest('hex')
  };
}
